import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface CyberSentinel3DProps {
  className?: string;
  isInteracting?: boolean;
}

export default function CyberSentinel3D({ className = '', isInteracting = false }: CyberSentinel3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const interactionRef = useRef(isInteracting);
  interactionRef.current = isInteracting;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 320;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 7;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Group to hold all sentinel components
    const sentinelGroup = new THREE.Group();
    scene.add(sentinelGroup);

    // 1. Central Core Nucleus (Pulsing icosahedron)
    const coreGeo = new THREE.IcosahedronGeometry(1.0, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x0088cc,
      emissiveIntensity: 0.8,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    sentinelGroup.add(coreMesh);

    // Inner glowing sphere
    const innerGeo = new THREE.SphereGeometry(0.55, 24, 24);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      transparent: true,
      opacity: 0.7,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    sentinelGroup.add(innerMesh);

    // 2. Gyroscopic Rotating Rings
    // Ring 1 (Cyan)
    const ring1Geo = new THREE.TorusGeometry(1.6, 0.02, 16, 80);
    const ring1Mat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: false });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    sentinelGroup.add(ring1);

    // Ring 2 (Purple/Violet)
    const ring2Geo = new THREE.TorusGeometry(2.0, 0.025, 16, 90);
    const ring2Mat = new THREE.MeshBasicMaterial({ color: 0xa855f7, wireframe: false });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = Math.PI / 3;
    sentinelGroup.add(ring2);

    // Ring 3 (Outer Emerald Defense Perimeter)
    const ring3Geo = new THREE.TorusGeometry(2.4, 0.015, 16, 100);
    const ring3Mat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.6 });
    const ring3 = new THREE.Mesh(ring3Geo, ring3Mat);
    ring3.rotation.y = Math.PI / 4;
    sentinelGroup.add(ring3);

    // 3. Orbiting Defense Drones / Satellites
    const droneGeo = new THREE.OctahedronGeometry(0.12, 0);
    const droneMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const drones: THREE.Mesh[] = [];
    const numDrones = 4;
    for (let i = 0; i < numDrones; i++) {
      const drone = new THREE.Mesh(droneGeo, droneMat);
      sentinelGroup.add(drone);
      drones.push(drone);
    }

    // 4. Surrounding Cyber Particle Constellation
    const particleCount = 200;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const radius = 2.8 + Math.random() * 1.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      particlePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particlePositions[i * 3 + 2] = radius * Math.cos(phi);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x818cf8,
      size: 0.04,
      transparent: true,
      opacity: 0.6,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    sentinelGroup.add(particles);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0x00f0ff, 2, 20);
    pointLight.position.set(2, 3, 4);
    scene.add(pointLight);

    const purpleLight = new THREE.PointLight(0xa855f7, 2, 20);
    purpleLight.position.set(-2, -3, 2);
    scene.add(purpleLight);

    // Mouse tracking for 3D parallax
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetX = x * 0.4;
      targetY = y * 0.3;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Animation loop
    let animId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();
      const speedMultiplier = interactionRef.current ? 2.5 : 1.0;

      // Smooth mouse parallax
      mouseX += (targetX - mouseX) * 0.05;
      mouseY += (targetY - mouseY) * 0.05;
      sentinelGroup.rotation.y = mouseX + elapsedTime * 0.2 * speedMultiplier;
      sentinelGroup.rotation.x = mouseY + Math.sin(elapsedTime * 0.5) * 0.1;

      // Rotate central core
      coreMesh.rotation.x = elapsedTime * 0.6 * speedMultiplier;
      coreMesh.rotation.y = elapsedTime * 0.8 * speedMultiplier;

      // Pulse central core scale
      const scale = 1.0 + Math.sin(elapsedTime * 3) * 0.08;
      coreMesh.scale.set(scale, scale, scale);

      // Rotate gyroscopic rings in counter directions
      ring1.rotation.x += 0.015 * speedMultiplier;
      ring1.rotation.y += 0.02 * speedMultiplier;

      ring2.rotation.y += 0.018 * speedMultiplier;
      ring2.rotation.z += 0.012 * speedMultiplier;

      ring3.rotation.x -= 0.01 * speedMultiplier;
      ring3.rotation.z += 0.015 * speedMultiplier;

      // Orbiting drones
      drones.forEach((drone, idx) => {
        const angle = elapsedTime * (0.8 + idx * 0.2) * speedMultiplier + (idx * Math.PI * 2) / numDrones;
        const dist = 1.9 + (idx % 2) * 0.3;
        drone.position.x = Math.cos(angle) * dist;
        drone.position.y = Math.sin(angle * 1.5) * (dist * 0.6);
        drone.position.z = Math.sin(angle) * dist;
        drone.rotation.x += 0.05;
        drone.rotation.y += 0.05;
      });

      // Slowly rotate particle field
      particles.rotation.y = -elapsedTime * 0.05;

      renderer.render(scene, camera);
    };

    animate();

    // Handle Resize
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      resizeObserver.disconnect();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      ring3Geo.dispose();
      ring3Mat.dispose();
      droneGeo.dispose();
      droneMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    };
  }, []);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Background Volumetric Neon Halo */}
      <div className="absolute w-[280px] h-[280px] rounded-full bg-gradient-to-tr from-cyan-500/20 via-purple-500/20 to-blue-500/20 blur-3xl pointer-events-none animate-pulse-glow" />
      {/* Canvas container */}
      <div ref={mountRef} className="w-[320px] h-[320px] sm:w-[380px] sm:h-[380px] relative z-10" />
    </div>
  );
}
