import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const PALETTES = {
  classic: {
    foliage: ['#064e3b', '#059669', '#10b981', '#34d399', '#a7f3d0'],
    tips: '#fde68a',
    garlandA: '#fbbf24',
    garlandB: '#fb7185',
    ornaments: ['#ef4444', '#f59e0b', '#fbbf24', '#38bdf8', '#f43f5e', '#fde047'],
    star: '#fde047',
    starLight: '#fbbf24',
    floor: '#34d399',
    floorAccent: '#fbbf24',
  },
  frost: {
    foliage: ['#0c4a6e', '#0284c7', '#38bdf8', '#7dd3fc', '#e0f2fe'],
    tips: '#ffffff',
    garlandA: '#7dd3fc',
    garlandB: '#c084fc',
    ornaments: ['#38bdf8', '#e0f2fe', '#818cf8', '#c084fc', '#22d3ee', '#f8fafc'],
    star: '#e0f2fe',
    starLight: '#38bdf8',
    floor: '#38bdf8',
    floorAccent: '#c084fc',
  },
  galaxy: {
    foliage: ['#3b0764', '#6d28d9', '#9333ea', '#c084fc', '#f472b6'],
    tips: '#fde047',
    garlandA: '#f472b6',
    garlandB: '#fde047',
    ornaments: ['#e879f9', '#fb7185', '#fde047', '#38bdf8', '#c084fc', '#f9a8d4'],
    star: '#f5d0fe',
    starLight: '#e879f9',
    floor: '#c084fc',
    floorAccent: '#fb7185',
  },
};

const FOLIAGE_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aHeightNorm;
  attribute float aZone;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMotionScale;
  uniform float uBeatEnergy;
  uniform vec4 uZonePulse;
  uniform float uWavePos;
  uniform float uWaveStrength;

  varying vec3 vColor;
  varying float vAlpha;

  float getZoneEnergy(float z) {
    if (z < 0.5) return uZonePulse.x;
    if (z < 1.5) return uZonePulse.y;
    if (z < 2.5) return uZonePulse.z;
    return uZonePulse.w;
  }

  void main() {
    vec3 pos = position;

    float breeze = (1.0 - aHeightNorm * 0.55) * 0.04 * uMotionScale;
    pos.x += sin(uTime * 1.35 + aPhase + pos.y * 0.9) * breeze;
    pos.z += cos(uTime * 1.15 + aPhase * 1.25) * breeze;

    float zoneE = getZoneEnergy(aZone);
    float waveDist = abs(aHeightNorm - uWavePos);
    float waveGlow = smoothstep(0.24, 0.0, waveDist) * uWaveStrength;

    float radialExpand = 1.0 + (zoneE * 0.05 + waveGlow * 0.06) * uMotionScale;
    pos.xz *= radialExpand;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.62 + 0.38 * sin(uTime * 2.8 + aPhase * 3.7);
    float musicBoost = zoneE * 0.72 + waveGlow * 0.85 + uBeatEnergy * 0.25;

    vColor = aColor * (0.52 + twinkle * 0.28 + musicBoost * 0.85)
           + vec3(1.0, 0.95, 0.8) * (waveGlow * 0.26 + zoneE * 0.16);
    vAlpha = clamp(0.38 + twinkle * 0.22 + musicBoost * 0.28, 0.0, 0.92);

    float computedSize = aSize * (0.88 + musicBoost * 0.36 + twinkle * 0.12);
    gl_PointSize = clamp(computedSize * uPixelRatio * (18.0 / max(-mvPosition.z, 1.0)), 1.4, 48.0);
  }
`;

const PARTICLE_FRAGMENT = /* glsl */ `
  uniform sampler2D uSprite;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 tex = texture2D(uSprite, gl_PointCoord);
    if (tex.a < 0.015) discard;
    gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
  }
`;

function createSoftOrbTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.25, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.28)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createSparkleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.2, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.16)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  // Crisp 4-point star flare
  ctx.save();
  ctx.translate(32, 32);
  for (let i = 0; i < 2; i++) {
    ctx.rotate((i * Math.PI) / 2);
    const beam = ctx.createLinearGradient(-30, 0, 30, 0);
    beam.addColorStop(0, 'rgba(255,255,255,0)');
    beam.addColorStop(0.5, 'rgba(255,255,255,0.95)');
    beam.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(-30, -1.6, 60, 3.2);
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export class ChristmasTreeScene {
  constructor(container, { onTreePluck, reducedMotion = false } = {}) {
    this.container = container;
    this.onTreePluck = onTreePluck;
    this.reducedMotion = reducedMotion;
    this.motionPaused = false;
    this.currentPaletteKey = 'classic';

    this.TREE_BASE_Y = -2.55;
    this.TREE_HEIGHT = 5.45;
    this.TREE_MAX_RADIUS = 2.25;

    // Musical reactive state (smoothly decays each frame — never rapid strobing)
    this.beatEnergy = 0;
    this.zonePulse = new THREE.Vector4(0, 0, 0, 0);
    this.wavePos = -0.4;
    this.waveStrength = 0;

    this.clock = new THREE.Clock();
    this.burstParticles = [];
    this.ornaments = [];

    this._initRenderer();
    this._initSceneAndCamera();
    this._buildTreeFoliage();
    this._buildGarlands();
    this._buildOrnaments();
    this._buildTopperStar();
    this._buildFloorAura();
    this._buildSnowfall();
    this._buildHitCollider();
    this._bindEvents();

    this._animate = this._animate.bind(this);
    this.rafId = requestAnimationFrame(this._animate);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.container.appendChild(this.renderer.domElement);
  }

  _initSceneAndCamera() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x040917, 0.042);

    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 80);
    this.camera.position.set(0, 0.55, 10.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 5.0;
    this.controls.maxDistance = 15.5;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.target.set(0, 0.28, 0);

    // Postprocessing bloom for magical holiday glow without washing out foliage colors
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.42, // strength
      0.36, // radius
      0.58  // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Ambient + dramatic holiday lighting for 3D baubles & extruded star
    const ambient = new THREE.AmbientLight(0x93c5fd, 0.55);
    this.scene.add(ambient);

    this.starLight = new THREE.PointLight(0xfbbf24, 3.6, 12, 1.5);
    this.starLight.position.set(0, this.TREE_BASE_Y + this.TREE_HEIGHT + 0.45, 0);
    this.scene.add(this.starLight);

    this.baseLight = new THREE.PointLight(0x34d399, 1.8, 10, 1.6);
    this.baseLight.position.set(0, this.TREE_BASE_Y + 0.3, 0);
    this.scene.add(this.baseLight);

    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);

    this.orbTexture = createSoftOrbTexture();
    this.sparkleTexture = createSparkleTexture();
  }

  _buildTreeFoliage() {
    const count = 6800;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const heightNorms = new Float32Array(count);
    const zones = new Float32Array(count);
    const tipFlags = new Float32Array(count);

    const tiers = 8;
    for (let i = 0; i < count; i++) {
      // Bias slightly toward lower thicker branches
      const h = 1 - Math.pow(Math.random(), 0.72);
      const tierProgress = (h * tiers) % 1;
      const tierDroop = 0.72 + 0.36 * (1 - tierProgress);

      const maxConeR = (1 - h * 0.94) * this.TREE_MAX_RADIUS * tierDroop;
      const angle = Math.random() * Math.PI * 2;
      const branchLobes = 1 + 0.14 * Math.cos(angle * 7 + h * 18.0);

      // Shell bias so outer tips are dense and luminous while interior still has volume
      const radialShell = Math.pow(Math.random(), 0.42);
      const r = maxConeR * branchLobes * radialShell;

      const y = this.TREE_BASE_Y + h * this.TREE_HEIGHT - Math.pow(radialShell, 2) * 0.16;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const isTip = radialShell > 0.87 && Math.random() > 0.45 ? 1 : 0;
      tipFlags[i] = isTip;
      sizes[i] = isTip ? 3.2 + Math.random() * 2.2 : 2.1 + Math.random() * 2.3;
      phases[i] = Math.random() * Math.PI * 2;
      heightNorms[i] = h;
      zones[i] = Math.min(3, Math.floor(h * 4));
    }

    this.foliageMeta = { count, heightNorms, tipFlags };

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aHeightNorm', new THREE.BufferAttribute(heightNorms, 1));
    geometry.setAttribute('aZone', new THREE.BufferAttribute(zones, 1));

    this.sharedUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.renderer.getPixelRatio() },
      uMotionScale: { value: this._getMotionScale() },
      uBeatEnergy: { value: 0 },
      uZonePulse: { value: this.zonePulse },
      uWavePos: { value: -0.5 },
      uWaveStrength: { value: 0 },
    };

    this.foliageMaterial = new THREE.ShaderMaterial({
      uniforms: {
        ...this.sharedUniforms,
        uSprite: { value: this.orbTexture },
      },
      vertexShader: FOLIAGE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.foliagePoints = new THREE.Points(geometry, this.foliageMaterial);
    this.treeGroup.add(this.foliagePoints);
    this._applyFoliagePalette();
  }

  _buildGarlands() {
    const count = 720;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const heightNorms = new Float32Array(count);
    const zones = new Float32Array(count);
    const strandIds = new Uint8Array(count);

    const turns = 5.5;
    for (let i = 0; i < count; i++) {
      const strand = i % 2;
      strandIds[i] = strand;
      const t = Math.floor(i / 2) / (count / 2);
      const h = 0.03 + t * 0.93;
      const theta = h * turns * Math.PI * 2 + strand * Math.PI;
      const baseR = (1 - h * 0.92) * this.TREE_MAX_RADIUS * 0.98;
      const jitter = (Math.random() - 0.5) * 0.06;

      positions[i * 3] = Math.cos(theta) * (baseR + jitter);
      positions[i * 3 + 1] = this.TREE_BASE_Y + h * this.TREE_HEIGHT + Math.sin(theta * 3) * 0.04;
      positions[i * 3 + 2] = Math.sin(theta) * (baseR + jitter);

      sizes[i] = 4.2 + (i % 5 === 0 ? 3.2 : Math.random() * 1.8);
      phases[i] = h * 14.0 + strand * 2.1;
      heightNorms[i] = h;
      zones[i] = (Math.floor(t * 16) + strand * 2) % 4;
    }

    this.garlandMeta = { count, strandIds };

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aHeightNorm', new THREE.BufferAttribute(heightNorms, 1));
    geometry.setAttribute('aZone', new THREE.BufferAttribute(zones, 1));

    this.garlandMaterial = new THREE.ShaderMaterial({
      uniforms: {
        ...this.sharedUniforms,
        uSprite: { value: this.sparkleTexture },
      },
      vertexShader: FOLIAGE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.garlandPoints = new THREE.Points(geometry, this.garlandMaterial);
    this.treeGroup.add(this.garlandPoints);
    this._applyGarlandPalette();
  }

  _buildOrnaments() {
    const count = 48;
    const sphereGeo = new THREE.SphereGeometry(0.085, 20, 20);
    const capGeo = new THREE.CylinderGeometry(0.024, 0.028, 0.035, 10);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      metalness: 0.85,
      roughness: 0.2,
    });

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const h = 0.07 + (i / count) * 0.83;
      const theta = i * goldenAngle * 2.4;
      const r = (1 - h * 0.91) * this.TREE_MAX_RADIUS * 0.92;

      const mat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.35,
        metalness: 0.65,
        roughness: 0.18,
      });

      const group = new THREE.Group();
      const bauble = new THREE.Mesh(sphereGeo, mat);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.088;
      group.add(bauble);
      group.add(cap);

      group.position.set(
        Math.cos(theta) * r,
        this.TREE_BASE_Y + h * this.TREE_HEIGHT,
        Math.sin(theta) * r
      );

      const baseScale = 0.82 + (1 - h * 0.45) * 0.42;
      group.scale.setScalar(baseScale);

      const zone = i % 4;
      this.treeGroup.add(group);
      this.ornaments.push({ group, mat, zone, baseScale, colorIndex: i });
    }
    this._applyOrnamentPalette();
  }

  _buildTopperStar() {
    const starShape = new THREE.Shape();
    const points = 5;
    const outerR = 0.36;
    const innerR = 0.155;
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * r;
      const y = -Math.sin(angle) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    extrudeGeo.center();

    this.starMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 1.75,
      metalness: 0.4,
      roughness: 0.15,
    });

    this.starMesh = new THREE.Mesh(extrudeGeo, this.starMat);
    const topY = this.TREE_BASE_Y + this.TREE_HEIGHT + 0.32;
    this.starMesh.position.set(0, topY, 0);

    // Glowing halo sprite behind the 3D star
    this.starHaloMat = new THREE.SpriteMaterial({
      map: this.sparkleTexture,
      color: 0xfde047,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starHalo = new THREE.Sprite(this.starHaloMat);
    this.starHalo.scale.set(1.35, 1.35, 1);
    this.starMesh.add(this.starHalo);

    this.treeGroup.add(this.starMesh);
    this._applyStarPalette();
  }

  _buildFloorAura() {
    const count = 1500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const heightNorms = new Float32Array(count);
    const zones = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const ringChoice = Math.random();
      let r;
      if (ringChoice < 0.35) {
        r = 1.05 + (Math.random() - 0.5) * 0.25;
      } else if (ringChoice < 0.7) {
        r = 2.15 + (Math.random() - 0.5) * 0.35;
      } else {
        r = 0.3 + Math.random() * 3.7;
      }
      const theta = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = this.TREE_BASE_Y - 0.08 + (Math.random() - 0.5) * 0.05;
      positions[i * 3 + 2] = Math.sin(theta) * r;

      sizes[i] = 2.0 + Math.random() * 2.6;
      phases[i] = r * 2.2 + Math.random() * Math.PI;
      heightNorms[i] = Math.min(1, r / 3.8);
      zones[i] = r < 1.8 ? 0 : 1;
    }

    this.floorMeta = { count, heightNorms };

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aHeightNorm', new THREE.BufferAttribute(heightNorms, 1));
    geometry.setAttribute('aZone', new THREE.BufferAttribute(zones, 1));

    this.floorMaterial = new THREE.ShaderMaterial({
      uniforms: {
        ...this.sharedUniforms,
        uSprite: { value: this.orbTexture },
      },
      vertexShader: FOLIAGE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.floorPoints = new THREE.Points(geometry, this.floorMaterial);
    this.scene.add(this.floorPoints);
    this._applyFloorPalette();
  }

  _buildSnowfall() {
    const count = 1400;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = -3.5 + Math.random() * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20;

      velocities[i * 3] = (Math.random() - 0.5) * 0.25;
      velocities[i * 3 + 1] = 0.45 + Math.random() * 0.65;
      velocities[i * 3 + 2] = Math.random() * Math.PI * 2; // sway phase
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.11,
      map: this.orbTexture,
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.snowPoints = new THREE.Points(geo, mat);
    this.snowVelocities = velocities;
    this.scene.add(this.snowPoints);
  }

  _buildHitCollider() {
    // Invisible cone + topper collider for click-to-chime stardust bursts
    const coneGeo = new THREE.ConeGeometry(this.TREE_MAX_RADIUS * 0.96, this.TREE_HEIGHT + 0.7, 16);
    const invisibleMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitCone = new THREE.Mesh(coneGeo, invisibleMat);
    this.hitCone.position.y = this.TREE_BASE_Y + (this.TREE_HEIGHT + 0.5) * 0.5;
    this.treeGroup.add(this.hitCone);

    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };
  }

  _bindEvents() {
    this._onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
      this.sharedUniforms.uPixelRatio.value = this.renderer.getPixelRatio();
    };
    window.addEventListener('resize', this._onResize);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    });

    dom.addEventListener('pointerup', (e) => {
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // User was orbiting camera, not clicking

      const ndc = new THREE.Vector2(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects([this.starMesh, this.hitCone], false);
      if (hits.length > 0) {
        const point = hits[0].point;
        const heightNorm = THREE.MathUtils.clamp(
          (point.y - this.TREE_BASE_Y) / (this.TREE_HEIGHT + 0.4),
          0,
          1
        );
        this.spawnStardustBurst(point, heightNorm);
        if (this.onTreePluck) {
          this.onTreePluck(heightNorm);
        }
      }
    });
  }

  spawnStardustBurst(origin, heightNorm = 0.5) {
    const palette = PALETTES[this.currentPaletteKey];
    const count = 38;
    const positions = new Float32Array(count * 3);
    const velocities = [];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 0.7 + Math.random() * 1.9;
      velocities.push(
        new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.abs(Math.cos(phi)) * speed * 0.9 + 0.4,
          Math.sin(phi) * Math.sin(theta) * speed
        )
      );
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const colorHex =
      palette.ornaments[Math.floor(heightNorm * (palette.ornaments.length - 1))] || palette.star;

    const mat = new THREE.PointsMaterial({
      size: 0.19,
      map: this.sparkleTexture,
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.burstParticles.push({ points, geo, mat, velocities, age: 0, maxAge: 1.15 });
  }

  /**
   * Triggered by MusicBox whenever a musical note rings!
   * @param {{ zone: number, velocity: number, isAccent: boolean }} noteEvent
   */
  triggerMusicalPulse({ zone = 1, velocity = 0.8, isAccent = false } = {}) {
    const clampedVel = THREE.MathUtils.clamp(velocity, 0.2, 1.0);
    // Smooth additive cap (gentle warm glow, safe from rapid flashing)
    if (zone === 0) this.zonePulse.x = Math.min(1.15, this.zonePulse.x + clampedVel * 0.75);
    else if (zone === 1) this.zonePulse.y = Math.min(1.15, this.zonePulse.y + clampedVel * 0.75);
    else if (zone === 2) this.zonePulse.z = Math.min(1.15, this.zonePulse.z + clampedVel * 0.8);
    else this.zonePulse.w = Math.min(1.2, this.zonePulse.w + clampedVel * 0.85);

    this.beatEnergy = Math.min(1.0, this.beatEnergy + clampedVel * 0.42);

    if (isAccent) {
      this.wavePos = 0.0;
      this.waveStrength = Math.min(1.0, 0.65 + clampedVel * 0.35);
    }
  }

  setPalette(key) {
    if (!PALETTES[key]) return;
    this.currentPaletteKey = key;
    this._applyFoliagePalette();
    this._applyGarlandPalette();
    this._applyOrnamentPalette();
    this._applyStarPalette();
    this._applyFloorPalette();
  }

  setMotionPaused(paused) {
    this.motionPaused = paused;
    this.sharedUniforms.uMotionScale.value = this._getMotionScale();
  }

  setReducedMotion(reduced) {
    this.reducedMotion = reduced;
    this.sharedUniforms.uMotionScale.value = this._getMotionScale();
  }

  _getMotionScale() {
    if (this.motionPaused) return 0.0;
    if (this.reducedMotion) return 0.18;
    return 1.0;
  }

  _applyFoliagePalette() {
    const palette = PALETTES[this.currentPaletteKey];
    const colorObjects = palette.foliage.map((hex) => new THREE.Color(hex));
    const tipColor = new THREE.Color(palette.tips);
    const attr = this.foliagePoints.geometry.getAttribute('aColor');
    const { count, heightNorms, tipFlags } = this.foliageMeta;

    for (let i = 0; i < count; i++) {
      if (tipFlags[i] > 0.5) {
        attr.setXYZ(i, tipColor.r, tipColor.g, tipColor.b);
      } else {
        const h = heightNorms[i];
        const idx = Math.min(
          colorObjects.length - 1,
          Math.floor((h * 0.65 + Math.random() * 0.35) * colorObjects.length)
        );
        const c = colorObjects[idx];
        attr.setXYZ(i, c.r, c.g, c.b);
      }
    }
    attr.needsUpdate = true;
  }

  _applyGarlandPalette() {
    const palette = PALETTES[this.currentPaletteKey];
    const colA = new THREE.Color(palette.garlandA);
    const colB = new THREE.Color(palette.garlandB);
    const attr = this.garlandPoints.geometry.getAttribute('aColor');
    const { count, strandIds } = this.garlandMeta;

    for (let i = 0; i < count; i++) {
      const c = strandIds[i] === 0 ? colA : colB;
      attr.setXYZ(i, c.r, c.g, c.b);
    }
    attr.needsUpdate = true;
  }

  _applyOrnamentPalette() {
    const palette = PALETTES[this.currentPaletteKey];
    for (const item of this.ornaments) {
      const hex = palette.ornaments[item.colorIndex % palette.ornaments.length];
      item.mat.color.set(hex);
      item.mat.emissive.set(hex);
    }
  }

  _applyStarPalette() {
    const palette = PALETTES[this.currentPaletteKey];
    this.starMat.color.set(palette.star);
    this.starMat.emissive.set(palette.starLight);
    this.starHaloMat.color.set(palette.star);
    this.starLight.color.set(palette.starLight);
    this.baseLight.color.set(palette.floor);
  }

  _applyFloorPalette() {
    const palette = PALETTES[this.currentPaletteKey];
    const colMain = new THREE.Color(palette.floor);
    const colAcc = new THREE.Color(palette.floorAccent);
    const attr = this.floorPoints.geometry.getAttribute('aColor');
    const { count } = this.floorMeta;

    for (let i = 0; i < count; i++) {
      const c = i % 4 === 0 ? colAcc : colMain;
      attr.setXYZ(i, c.r * 0.75, c.g * 0.75, c.b * 0.75);
    }
    attr.needsUpdate = true;
  }

  _animate() {
    this.rafId = requestAnimationFrame(this._animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const motionScale = this._getMotionScale();

    if (motionScale > 0) {
      this.sharedUniforms.uTime.value += dt * (this.reducedMotion ? 0.35 : 1.0);
      this.treeGroup.rotation.y += dt * 0.22 * motionScale * (1 + this.beatEnergy * 0.45);
    }

    // Smooth exponential decay of musical glow pulses
    const decay = Math.exp(-dt * 4.2);
    this.zonePulse.multiplyScalar(decay);
    this.beatEnergy *= Math.exp(-dt * 3.6);
    this.sharedUniforms.uBeatEnergy.value = this.beatEnergy;

    if (this.waveStrength > 0.01) {
      this.wavePos += dt * 1.45;
      this.waveStrength *= Math.exp(-dt * 2.2);
      if (this.wavePos > 1.3) this.waveStrength = 0;
    } else {
      this.waveStrength = 0;
    }
    this.sharedUniforms.uWavePos.value = this.wavePos;
    this.sharedUniforms.uWaveStrength.value = this.waveStrength;

    // Update 3D ornaments & topper star brightness smoothly
    const zoneValues = [this.zonePulse.x, this.zonePulse.y, this.zonePulse.z, this.zonePulse.w];
    for (const item of this.ornaments) {
      const zVal = zoneValues[item.zone];
      item.mat.emissiveIntensity = 0.32 + zVal * 1.65;
      const pulseScale = item.baseScale * (1 + zVal * 0.14 * motionScale);
      item.group.scale.setScalar(pulseScale);
    }

    const trebleBoost = this.zonePulse.w;
    this.starMat.emissiveIntensity = 1.65 + trebleBoost * 1.9 + this.beatEnergy * 0.6;
    const starScale = 1 + (trebleBoost * 0.18 + this.beatEnergy * 0.06) * Math.max(0.3, motionScale);
    this.starMesh.scale.setScalar(starScale);
    this.starLight.intensity = 3.4 + trebleBoost * 3.2 + this.beatEnergy * 1.5;

    // Update snowfall
    if (motionScale > 0) {
      const snowPos = this.snowPoints.geometry.getAttribute('position');
      const arr = snowPos.array;
      const t = this.sharedUniforms.uTime.value;
      const snowSpeedScale = motionScale * (1 + this.beatEnergy * 0.25);

      for (let i = 0; i < arr.length / 3; i++) {
        const idx = i * 3;
        arr[idx + 1] -= this.snowVelocities[idx + 1] * dt * snowSpeedScale;
        arr[idx] += Math.sin(t * 0.8 + this.snowVelocities[idx + 2]) * 0.22 * dt * motionScale;

        if (arr[idx + 1] < -3.6) {
          arr[idx + 1] = 10.2;
          arr[idx] = (Math.random() - 0.5) * 20;
          arr[idx + 2] = (Math.random() - 0.5) * 20;
        }
      }
      snowPos.needsUpdate = true;
    }

    // Update interactive click stardust bursts
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const b = this.burstParticles[i];
      b.age += dt;
      if (b.age >= b.maxAge) {
        this.scene.remove(b.points);
        b.geo.dispose();
        b.mat.dispose();
        this.burstParticles.splice(i, 1);
        continue;
      }
      const posAttr = b.geo.getAttribute('position');
      const arr = posAttr.array;
      for (let j = 0; j < b.velocities.length; j++) {
        const v = b.velocities[j];
        v.y -= 1.8 * dt;
        v.multiplyScalar(0.97);
        arr[j * 3] += v.x * dt;
        arr[j * 3 + 1] += v.y * dt;
        arr[j * 3 + 2] += v.z * dt;
      }
      posAttr.needsUpdate = true;
      b.mat.opacity = 1 - Math.pow(b.age / b.maxAge, 1.6);
    }

    this.controls.update();
    this.composer.render();
  }
}
