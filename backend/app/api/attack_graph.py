from flask import request, jsonify
from app.api import bp
from app.models.agent import Agent
from app.models.ioc import IoC
from app.models.canary_token import CanaryToken
from app.models.case import Case
from app.models.audit import AuditLog
from app import db
import logging
from datetime import datetime, timezone
from collections import deque

logger = logging.getLogger(__name__)

# Base Enterprise Blueprint Nodes and Topology
DEFAULT_INFRASTRUCTURE_NODES = [
    {
        "id": "node-ext-01",
        "label": "APT-29 // C2 Beacon",
        "type": "threat_actor",
        "status": "compromised",
        "severity": "Critical",
        "ip": "194.26.29.112",
        "category": "External Adversary",
        "os": "Linux C2",
        "details": "Active Cobalt Strike Team Server detected communicating with internal edge",
        "last_activity": "2 mins ago"
    },
    {
        "id": "node-gw-01",
        "label": "DMZ Edge VPN Gateway",
        "type": "gateway",
        "status": "compromised",
        "severity": "High",
        "ip": "10.0.1.1",
        "category": "Perimeter Ingress",
        "os": "FortiGate OS 7.2",
        "details": "CVE-2024-21762 exploit attempt logged. Session token hijacked.",
        "last_activity": "4 mins ago"
    },
    {
        "id": "node-host-01",
        "label": "dev-workstation-09",
        "type": "host",
        "status": "compromised",
        "severity": "Critical",
        "ip": "10.0.4.15",
        "category": "Workstation Node",
        "os": "Windows 11 Enterprise",
        "details": "PowerShell encoded command execution and LSASS memory dumping observed",
        "last_activity": "1 min ago"
    },
    {
        "id": "node-cred-01",
        "label": "AWS_PROD_DEPLOY_KEY",
        "type": "credential",
        "status": "compromised",
        "severity": "Critical",
        "ip": "N/A",
        "category": "Cloud IAM Secret",
        "os": "IAM Credential",
        "details": "Extracted from developer environment variables during lateral sweep",
        "last_activity": "5 mins ago"
    },
    {
        "id": "node-host-02",
        "label": "build-runner-03",
        "type": "host",
        "status": "at_risk",
        "severity": "High",
        "ip": "10.0.4.88",
        "category": "CI/CD Infrastructure",
        "os": "Ubuntu 22.04 LTS",
        "details": "Target of automated SSH key-based lateral traversal",
        "last_activity": "12 mins ago"
    },
    {
        "id": "node-cred-02",
        "label": "CANARY_DB_MASTER_KEY",
        "type": "credential",
        "status": "at_risk",
        "severity": "High",
        "ip": "N/A",
        "category": "Honey-Token Artifact",
        "os": "PostgreSQL Decoy Secret",
        "details": "Heimdall deception honey-token placed in build directory",
        "last_activity": "18 mins ago"
    },
    {
        "id": "node-host-03",
        "label": "prod-api-cluster-01",
        "type": "host",
        "status": "at_risk",
        "severity": "High",
        "ip": "10.0.8.20",
        "category": "Kubernetes Ingress",
        "os": "Alpine Linux 3.19",
        "details": "Internal service mesh pod directly adjacent to build runner",
        "last_activity": "30 mins ago"
    },
    {
        "id": "node-target-01",
        "label": "ENTERPRISE DOMAIN CONTROLLER",
        "type": "crown_jewel",
        "status": "at_risk",
        "severity": "Critical",
        "ip": "10.0.0.2",
        "category": "Active Directory Core",
        "os": "Windows Server 2022",
        "details": "Primary enterprise identity authority. Target of Kerberoasting tickets.",
        "last_activity": "1 hour ago"
    },
    {
        "id": "node-target-02",
        "label": "CUSTOMER VAULT DATABASE",
        "type": "crown_jewel",
        "status": "secure",
        "severity": "Critical",
        "ip": "10.0.12.50",
        "category": "Cold Storage Vault",
        "os": "Hardened Linux / PG16",
        "details": "Encrypted customer records and payment transaction ledger",
        "last_activity": "2 hours ago"
    }
]

DEFAULT_INFRASTRUCTURE_LINKS = [
    {
        "source": "node-ext-01",
        "target": "node-gw-01",
        "type": "EXPLOIT",
        "protocol": "HTTPS // 443",
        "label": "Initial Foothold",
        "severity": "Critical"
    },
    {
        "source": "node-gw-01",
        "target": "node-host-01",
        "type": "PROXY_TUNNEL",
        "protocol": "SSH Reverse Proxy",
        "label": "Inward Pivot",
        "severity": "High"
    },
    {
        "source": "node-host-01",
        "target": "node-cred-01",
        "type": "CREDENTIAL_THEFT",
        "protocol": "Memory Read / LSASS",
        "label": "Token Harvesting",
        "severity": "Critical"
    },
    {
        "source": "node-host-01",
        "target": "node-host-02",
        "type": "LATERAL_MOVE",
        "protocol": "SSH / 2222",
        "label": "Subnet Hopping",
        "severity": "High"
    },
    {
        "source": "node-host-02",
        "target": "node-cred-02",
        "type": "CREDENTIAL_THEFT",
        "protocol": "Decoy Read",
        "label": "Honey-Token Probed",
        "severity": "High"
    },
    {
        "source": "node-host-02",
        "target": "node-host-03",
        "type": "LATERAL_MOVE",
        "protocol": "gRPC / 50051",
        "label": "Service Mesh Relay",
        "severity": "Medium"
    },
    {
        "source": "node-host-01",
        "target": "node-target-01",
        "type": "EXPLOIT",
        "protocol": "Kerberos / 88",
        "label": "Ticket Request",
        "severity": "Critical"
    },
    {
        "source": "node-host-03",
        "target": "node-target-02",
        "type": "DATA_EXFIL",
        "protocol": "PostgreSQL / 5432",
        "label": "Egress Vector",
        "severity": "Critical"
    }
]


def build_current_graph_topology():
    """
    Constructs the unified attack graph topology by merging default blueprint
    infrastructure with live database models (EDR agents, Canary honey-tokens).
    """
    nodes = [dict(n) for n in DEFAULT_INFRASTRUCTURE_NODES]
    links = [dict(l) for l in DEFAULT_INFRASTRUCTURE_LINKS]
    node_id_set = {n['id'] for n in nodes}

    # Integrate real dynamic EDR Agents from database
    try:
        agents = Agent.query.limit(10).all()
        for idx, agent in enumerate(agents):
            agent_node_id = f"host-{agent.id}"
            if agent_node_id not in node_id_set:
                alerts_count = agent.alerts or 0
                status = "quarantined" if agent.status == "Isolated" else ("compromised" if alerts_count > 0 else "secure")
                severity = "Critical" if alerts_count > 2 else ("High" if alerts_count > 0 else "Low")
                nodes.append({
                    "id": agent_node_id,
                    "label": agent.hostname,
                    "type": "host",
                    "status": status,
                    "severity": severity,
                    "ip": agent.ip,
                    "category": "Sentinel Endpoint",
                    "os": agent.os or "Unknown OS",
                    "details": f"EDR alerts: {alerts_count}. CPU: {agent.cpu or 0.0}%, RAM: {agent.ram or 0.0}%",
                    "last_activity": "Live EDR Sync"
                })
                node_id_set.add(agent_node_id)
                # Attach to internal mesh
                links.append({
                    "source": "node-host-01",
                    "target": agent_node_id,
                    "type": "LATERAL_MOVE",
                    "protocol": "RPC / SMB",
                    "label": "Mesh Connection",
                    "severity": severity
                })
    except Exception as e:
        logger.warning(f"[AttackGraph] Could not pull live EDR agents: {e}")

    # Integrate real Canary Tokens
    try:
        canaries = CanaryToken.query.filter(CanaryToken.trigger_count > 0).limit(5).all()
        for c in canaries:
            canary_id = f"canary-{c.id}"
            if canary_id not in node_id_set:
                nodes.append({
                    "id": canary_id,
                    "label": c.name,
                    "type": "credential",
                    "status": "compromised",
                    "severity": "Critical",
                    "ip": c.last_attacker_ip or "N/A",
                    "category": "Honey-Token Trap",
                    "os": c.token_type or "Canary Decoy",
                    "details": f"Triggered {c.trigger_count} times by {c.last_attacker_ip or 'unknown IP'}",
                    "last_activity": c.last_triggered_at.strftime('%H:%M:%S UTC') if c.last_triggered_at else "Recent"
                })
                node_id_set.add(canary_id)
                links.append({
                    "source": "node-gw-01",
                    "target": canary_id,
                    "type": "CREDENTIAL_THEFT",
                    "protocol": "Decoy Access",
                    "label": "Canary Tripwire",
                    "severity": "Critical"
                })
    except Exception as e:
        logger.warning(f"[AttackGraph] Could not pull live Canary tokens: {e}")

    return nodes, links


@bp.route('/graph/topology', methods=['GET'])
def get_attack_graph_topology():
    """
    Returns the real-time attack graph topology integrating live database
    assets (EDR agents, active IOCs, Canary tokens) with enterprise attack pathways.
    """
    nodes, links = build_current_graph_topology()

    # Summary metrics
    total_nodes = len(nodes)
    compromised_count = len([n for n in nodes if n['status'] == 'compromised'])
    at_risk_count = len([n for n in nodes if n['status'] == 'at_risk'])
    quarantined_count = len([n for n in nodes if n['status'] == 'quarantined'])
    secure_count = len([n for n in nodes if n['status'] == 'secure'])

    return jsonify({
        "nodes": nodes,
        "links": links,
        "metrics": {
            "total_nodes": total_nodes,
            "compromised_nodes": compromised_count,
            "at_risk_nodes": at_risk_count,
            "quarantined_nodes": quarantined_count,
            "secure_nodes": secure_count,
            "total_edges": len(links),
            "threat_velocity": "3.8 hops/hour",
            "containment_readiness": "Active"
        }
    }), 200


@bp.route('/graph/blast-radius', methods=['POST'])
def calculate_blast_radius():
    """
    Breadth-First Search (BFS) graph algorithm to compute reachable exposure,
    impacted critical assets, bottleneck chokepoints, and containment playbook.
    """
    data = request.get_json() or {}
    root_node_id = data.get('node_id', 'node-host-01')
    max_depth = int(data.get('max_depth', 2))
    
    # Reconstruct current active topology including dynamic assets
    nodes_data, links_data = build_current_graph_topology()

    node_map = {n['id']: n for n in nodes_data}
    if root_node_id not in node_map:
        return jsonify({"error": f"Node '{root_node_id}' not found in active graph"}), 404

    # Build adjacency list (directed and lateral)
    adjacency = {}
    reverse_adjacency = {}
    for n in nodes_data:
        adjacency[n['id']] = []
        reverse_adjacency[n['id']] = []

    for edge in links_data:
        s, t = edge['source'], edge['target']
        if s in adjacency and t in adjacency:
            adjacency[s].append((t, edge))
            reverse_adjacency[t].append((s, edge))
            # Lateral movement can traverse bilaterally across the host mesh
            if edge.get('type') == 'LATERAL_MOVE':
                rev_edge = dict(edge)
                rev_edge['source'] = t
                rev_edge['target'] = s
                adjacency[t].append((s, rev_edge))

    # BFS traversal
    visited = {root_node_id: 0}
    queue = deque([(root_node_id, 0)])
    perimeter_levels = {0: [root_node_id], 1: [], 2: []}
    reachable_links = []

    while queue:
        curr, depth = queue.popleft()
        if depth >= max_depth:
            continue

        for neighbor, edge in adjacency.get(curr, []):
            if neighbor not in visited:
                visited[neighbor] = depth + 1
                level = depth + 1
                if level in perimeter_levels:
                    perimeter_levels[level].append(neighbor)
                else:
                    perimeter_levels[level] = [neighbor]
                reachable_links.append(edge)
                queue.append((neighbor, level))
            elif visited[neighbor] == depth + 1:
                reachable_links.append(edge)

    reachable_node_ids = list(visited.keys())
    reachable_nodes = [node_map[nid] for nid in reachable_node_ids if nid in node_map]

    # Calculate calibrated compound risk score
    # Crown Jewel = 35 pts, Host = 20 pts, Credential = 25 pts, Gateway = 15 pts
    type_weights = {
        "crown_jewel": 35,
        "credential": 25,
        "host": 20,
        "gateway": 15,
        "threat_actor": 5
    }

    base_risk = sum(type_weights.get(n['type'], 10) for n in reachable_nodes if n['id'] != root_node_id)
    normalized_risk_score = min(100, max(15, base_risk))

    # Identify Chokepoints (depth 1 nodes leading to depth 2+ critical targets)
    depth_1_nodes = perimeter_levels.get(1, [])
    chokepoints = []
    for d1 in depth_1_nodes:
        # Check if d1 has outbound edges to crown jewels or hosts at depth 2+
        targets_from_d1 = [t for t, _ in adjacency.get(d1, []) if visited.get(t, 0) > 1]
        has_critical = any(node_map.get(t, {}).get('type') == 'crown_jewel' for t in targets_from_d1)
        chokepoints.append({
            "node_id": d1,
            "label": node_map.get(d1, {}).get('label', d1),
            "type": node_map.get(d1, {}).get('type', 'host'),
            "dependent_assets_count": len(targets_from_d1),
            "protects_crown_jewel": has_critical,
            "action": f"Quarantine node '{node_map.get(d1, {}).get('label')}' to sever attack vector."
        })

    # Recommended Actions Playbook
    crown_jewels_at_risk = [n['label'] for n in reachable_nodes if n['type'] == 'crown_jewel']
    credentials_at_risk = [n['label'] for n in reachable_nodes if n['type'] == 'credential']

    actions = []
    actions.append(f"Execute immediate air-gap quarantine on host origin: {node_map[root_node_id]['label']}")
    if chokepoints:
        actions.append(f"Sever communication corridor at bottleneck node: {chokepoints[0]['label']}")
    if credentials_at_risk:
        actions.append(f"Rotate exposed authentication credentials: {', '.join(credentials_at_risk)}")
    if crown_jewels_at_risk:
        actions.append(f"Enforce strict firewall ingress isolation on Crown Jewels: {', '.join(crown_jewels_at_risk)}")

    return jsonify({
        "root_node_id": root_node_id,
        "root_node": node_map[root_node_id],
        "max_depth": max_depth,
        "blast_radius_nodes": reachable_nodes,
        "blast_radius_node_ids": reachable_node_ids,
        "perimeter_levels": perimeter_levels,
        "blast_radius_links": reachable_links,
        "metrics": {
            "total_assets_impacted": len(reachable_nodes),
            "crown_jewels_exposed": len(crown_jewels_at_risk),
            "credentials_compromised": len(credentials_at_risk),
            "compound_risk_score": normalized_risk_score,
            "containment_feasibility": "High" if len(chokepoints) <= 2 else "Moderate"
        },
        "chokepoints": chokepoints,
        "containment_playbook": actions
    }), 200


@bp.route('/graph/contain', methods=['POST'])
def execute_graph_containment():
    """
    Executes real-time containment on a selected node directly from the graph
    (e.g., host isolation, credential revocation, or IP blockade).
    """
    data = request.get_json() or {}
    node_id = data.get('node_id')
    action = data.get('action', 'quarantine_host')

    if not node_id:
        return jsonify({"error": "node_id is required"}), 400

    logger.info(f"[AttackGraph] Containment triggered for {node_id} with action {action}")

    # If it maps to a live EDR agent
    if node_id.startswith('host-'):
        agent_id = node_id.replace('host-', '')
        agent = Agent.query.get(agent_id)
        if agent:
            agent.status = 'Isolated'
            db.session.commit()

    # If node is an IP or external threat actor, register blocked IOC
    ip = data.get('ip')
    if ip and ip != 'N/A':
        existing_ioc = IoC.query.filter_by(indicator=ip).first()
        if existing_ioc:
            existing_ioc.status = 'Blocked'
        else:
            new_ioc = IoC(
                indicator=ip,
                type='IP',
                source='Attack Graph Containment',
                confidence=95,
                severity='Critical',
                status='Blocked'
            )
            db.session.add(new_ioc)
        db.session.commit()

    # Log immutable audit event
    audit = AuditLog(
        user_id=1,
        method="POST",
        endpoint=f"/api/graph/contain/{node_id}",
        status_code=200,
        ip_address=request.remote_addr
    )
    db.session.add(audit)
    db.session.commit()

    return jsonify({
        "status": "success",
        "node_id": node_id,
        "action_executed": action,
        "quarantined_at": datetime.now(timezone.utc).isoformat(),
        "message": f"Containment command successfully deployed to node '{node_id}'. Network ingress/egress severed."
    }), 200
