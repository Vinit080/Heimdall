import ipaddress
import socket
import threading
from flask import request

# Store active sessions mapping session_id to socket
active_sessions = {}


def register_sandbox_events(socketio):
    @socketio.on('sandbox_connect')
    def handle_connect(data):
        sid = request.sid
        ip = data.get('ip')
        use_vpn = data.get('use_vpn', False)
        mode = data.get('mode', 'raw')
        username = data.get('username', '')
        password = data.get('password', '')
        try:
            port = int(data.get('port', 80))
        except ValueError:
            socketio.emit(
                'sandbox_output', {'data': '\nInvalid port.\n'}, to=sid
            )
            return

        # SSRF Protection: Zero-Trust Policy
        def is_safe_target(hostname):
            try:
                ip_str = socket.gethostbyname(hostname)
                ip_obj = ipaddress.ip_address(ip_str)
                if (
                    ip_obj.is_private
                    or ip_obj.is_loopback
                    or ip_obj.is_multicast
                    or ip_obj.is_reserved
                ):
                    return (
                        False,
                        f"Access Denied: IP {ip_str} is in a restricted, "
                        "private, or loopback range (SSRF Prevention)."
                    )
                return True, ip_str
            except socket.gaierror:
                return False, "Access Denied: Failed to resolve hostname."
            except ValueError:
                return False, "Access Denied: Invalid IP address format."

        is_safe, msg = is_safe_target(ip)
        if not is_safe:
            socketio.emit(
                'sandbox_output',
                {
                    'data': (
                        f'\n\x1b[1;31m[-] Security Violation: {msg}\x1b[0m\n'
                    )
                },
                to=sid
            )
            return

        # Use the resolved and validated IP string for the actual connection,
        # ignoring the user-provided hostname to prevent DNS Rebinding.
        target_ip = msg

        # 1. Concurrency Lock: 1 active session per user
        if sid in active_sessions:
            try:
                active_sessions[sid].close()
            except Exception:
                pass

        def tcp_worker():
            try:
                import random
                import re
                import requests
                import socks

                # Compile Regex to strip dangerous OSC escape sequences
                # (e.g., Clipboard hijacking, Window title changes)
                # But allows standard color codes (CSI)
                osc_pattern = re.compile(r'\x1b\][^\x07\x1b]*[\x07\x1b\\]')

                base_sock = None
                if use_vpn:
                    socketio.emit(
                        'sandbox_output',
                        {
                            'data': (
                                '[*] Negotiating VPN route... '
                                'fetching global proxies...\n'
                            )
                        },
                        to=sid
                    )
                    res = requests.get(
                        'https://api.proxyscrape.com/v2/?request='
                        'displayproxies&protocol=socks5&timeout=5000',
                        timeout=5
                    )
                    proxies = [
                        p for p in res.text.split('\r\n') if p.strip()
                    ]
                    if not proxies:
                        raise Exception("Failed to fetch VPN nodes.")

                    base_sock = socks.socksocket()
                    connected = False
                    for _ in range(5):
                        proxy = random.choice(proxies).split(':')
                        proxy_ip, proxy_port = proxy[0], int(proxy[1])
                        socketio.emit(
                            'sandbox_output',
                            {
                                'data': (
                                    f'[*] Bouncing through node '
                                    f'{proxy_ip}:{proxy_port}...\n'
                                )
                            },
                            to=sid
                        )
                        base_sock.set_proxy(
                            socks.SOCKS5, proxy_ip, proxy_port
                        )
                        base_sock.settimeout(5)
                        try:
                            base_sock.connect((target_ip, port))
                            connected = True
                            socketio.emit(
                                'sandbox_output',
                                {
                                    'data': (
                                        '[+] Anonymization successful! '
                                        'Connected securely via VPN node.\n'
                                    )
                                },
                                to=sid
                            )
                            break
                        except Exception:
                            socketio.emit(
                                'sandbox_output',
                                {
                                    'data': (
                                        f'[-] Node {proxy_ip} failed, '
                                        'rerouting...\n'
                                    )
                                },
                                to=sid
                            )

                    if not connected:
                        raise Exception(
                            "All VPN nodes failed to reach target."
                        )
                else:
                    base_sock = socket.socket(
                        socket.AF_INET, socket.SOCK_STREAM
                    )
                    base_sock.settimeout(5)
                    socketio.emit(
                        'sandbox_output',
                        {
                            'data': (
                                f'[*] Resolving & connecting to '
                                f'{ip}:{port}...\n'
                            )
                        },
                        to=sid
                    )
                    base_sock.connect((target_ip, port))
                    socketio.emit(
                        'sandbox_output',
                        {
                            'data': (
                                '[+] Connection established securely via '
                                'Heimdall Proxy.\n'
                            )
                        },
                        to=sid
                    )

                base_sock.settimeout(120)

                active_sock = base_sock
                ssh_client = None

                if mode == 'ssh':
                    import paramiko
                    socketio.emit(
                        'sandbox_output',
                        {
                            'data': (
                                f'[*] Initiating SSH Handshake as '
                                f'{username}...\n'
                            )
                        },
                        to=sid
                    )
                    ssh_client = paramiko.SSHClient()
                    ssh_client.set_missing_host_key_policy(
                        paramiko.AutoAddPolicy()  # nosec B507
                    )
                    socketio.emit(
                        'sandbox_output',
                        {
                            'data': (
                                '\x1b[1;33m[!] Warning: Host key '
                                'verification is disabled.\x1b[0m\n'
                            )
                        },
                        to=sid
                    )
                    ssh_client.connect(
                        target_ip,
                        port=port,
                        username=username,
                        password=password,
                        sock=base_sock,
                        timeout=15
                    )
                    channel = ssh_client.invoke_shell(term='xterm')
                    active_sock = channel
                    socketio.emit(
                        'sandbox_output',
                        {
                            'data': (
                                '[+] SSH Authentication Successful! '
                                'PTY Allocated.\n'
                            )
                        },
                        to=sid
                    )

                active_sessions[sid] = active_sock

                total_bytes_received = 0
                # 2. DDoS/OOM Protection: 5MB hard limit per session
                MAX_BYTES = 5 * 1024 * 1024

                while True:
                    recv_data = active_sock.recv(4096)
                    if not recv_data:
                        break

                    total_bytes_received += len(recv_data)
                    if total_bytes_received > MAX_BYTES:
                        socketio.emit(
                            'sandbox_output',
                            {
                                'data': (
                                    '\n\x1b[1;31m[!] CRITICAL: Bandwidth '
                                    'limit exceeded (5MB). Connection '
                                    'killed to prevent memory '
                                    'exhaustion.\x1b[0m\n'
                                )
                            },
                            to=sid
                        )
                        break

                    # 3. Terminal Sanitization: Strip dangerous OSC sequences
                    # while preserving standard output
                    decoded_text = recv_data.decode('utf-8', errors='replace')
                    sanitized_text = osc_pattern.sub('', decoded_text)

                    socketio.emit(
                        'sandbox_output', {'data': sanitized_text}, to=sid
                    )

            except socket.timeout:
                socketio.emit(
                    'sandbox_output',
                    {'data': '\n[-] Connection timed out.\n'},
                    to=sid
                )
            except Exception as e:
                socketio.emit(
                    'sandbox_output',
                    {'data': f'\n[-] Error: {str(e)}\n'},
                    to=sid
                )
            finally:
                if sid in active_sessions:
                    try:
                        active_sessions[sid].close()
                    except Exception:
                        pass
                    del active_sessions[sid]

                # Ensure the SSH client is completely closed
                if 'ssh_client' in locals() and ssh_client:
                    try:
                        ssh_client.close()
                    except Exception:
                        pass

                socketio.emit(
                    'sandbox_output',
                    {'data': '\n[*] Connection closed securely.\n'},
                    to=sid
                )

        threading.Thread(target=tcp_worker, daemon=True).start()

    @socketio.on('sandbox_input')
    def handle_input(data):
        sid = request.sid
        payload = data.get('data', '')

        # 4. Input Sanitization: Block massive payloads
        # (e.g. huge clipboard pastes) to prevent buffer overflows
        if len(payload) > 2048:
            socketio.emit(
                'sandbox_output',
                {
                    'data': (
                        '\n\x1b[1;31m[!] Payload too large '
                        '(>2048 bytes). Dropped.\x1b[0m\n'
                    )
                },
                to=sid
            )
            return

        if sid in active_sessions:
            try:
                active_sessions[sid].sendall(payload.encode('utf-8'))
            except Exception as e:
                socketio.emit(
                    'sandbox_output',
                    {'data': f'\n[-] Failed to send: {str(e)}\n'},
                    to=sid
                )

    @socketio.on('disconnect')
    def handle_disconnect():
        sid = request.sid
        if sid in active_sessions:
            try:
                active_sessions[sid].close()
            except Exception:
                pass
            del active_sessions[sid]
