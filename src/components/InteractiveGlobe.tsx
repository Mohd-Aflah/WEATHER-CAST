import { useEffect, useState, useRef } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';

interface InteractiveGlobeProps {
  onCountryClick: (countryName: string, lat: number, lng: number) => void;
}

function useWindowSize() {
  const [size, setSize] = useState([window.innerWidth, window.innerHeight]);
  useEffect(() => {
    const onResize = () => setSize([window.innerWidth, window.innerHeight]);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

export default function InteractiveGlobe({ onCountryClick }: InteractiveGlobeProps) {
  const globeRef = useRef<any>(null);
  const [countries, setCountries] = useState<any>({ features: [] });
  const [hoverD, setHoverD] = useState<any>(null);
  const [w, h] = useWindowSize();

  useEffect(() => {
    // Fetch world countries GeoJSON
    fetch('https://raw.githubusercontent.com/vasturiano/react-globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson')
      .then(res => res.json())
      .then(setCountries);
  }, []);

  const colorMap = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg';
  const normalMap = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_normal_2048.jpg';
  const cloudsMap = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png';

  useEffect(() => {
    if (!globeRef.current) return;
    
    // The globe component has a method to get the scene
    const scene = globeRef.current.scene();
    let reqId: number;
    let clouds: THREE.Mesh | null = null;
    let isMounted = true;
    
    new THREE.TextureLoader().load(cloudsMap, cloudsTexture => {
      if (!isMounted) return;
      // Create cloud layer
      clouds = new THREE.Mesh(
        new THREE.SphereGeometry(globeRef.current!.getGlobeRadius() * 1.012, 64, 64),
        new THREE.MeshPhongMaterial({
          map: cloudsTexture,
          transparent: true,
          opacity: 0.7,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      
      // Make it slightly rotated to look natural
      clouds.rotation.z = 0.2;
      scene.add(clouds);
      
      const animateClouds = () => {
        if (!isMounted) return;
        if (clouds) clouds.rotation.y += 0.0005; // slowly rotate clouds
        reqId = requestAnimationFrame(animateClouds);
      };
      animateClouds();
    });

    // Start auto-rotation
    globeRef.current.controls().autoRotate = true;
    globeRef.current.controls().autoRotateSpeed = 0.5;
    globeRef.current.controls().enableZoom = true;
    
    // Adjust initial zoom for mobile screens
    const isMobile = window.innerWidth < 768;
    globeRef.current.pointOfView({ altitude: isMobile ? 3.5 : 2.5 }, 0);
    
    return () => {
      isMounted = false;
      if (reqId) cancelAnimationFrame(reqId);
      if (clouds) scene.remove(clouds);
    };
  }, [globeRef.current]);

  return (
    <Globe
      ref={globeRef}
      width={w}
      height={h}
      backgroundColor="rgba(0,0,0,0)"
      globeImageUrl={colorMap}
      bumpImageUrl={normalMap}
      polygonsData={countries.features}
      polygonAltitude={d => d === hoverD ? 0.06 : 0.01}
      polygonCapColor={d => d === hoverD ? 'rgba(139, 92, 246, 0.4)' : 'rgba(255, 255, 255, 0.0)'}
      polygonSideColor={() => 'rgba(139, 92, 246, 0.1)'}
      polygonStrokeColor={() => 'rgba(139, 92, 246, 0.4)'}
      onPolygonHover={setHoverD}
      onPolygonClick={(d: any) => {
        const countryName = d.properties.ADMIN;
        let lat = 0, lng = 0;
        
        try {
          const coords = d.geometry.type === 'Polygon' ? d.geometry.coordinates[0] : d.geometry.coordinates[0][0];
          if (coords && coords.length > 0) {
            coords.forEach((c: number[]) => { lng += c[0]; lat += c[1]; });
            lat /= coords.length; lng /= coords.length;
          }
        } catch (e) {
          // Fallback if geometry parsing fails
        }
        
        // Disable auto rotate upon interaction
        if (globeRef.current) {
          globeRef.current.controls().autoRotate = false;
          globeRef.current.pointOfView({ lat, lng, altitude: 1.2 }, 1000);
        }
        
        onCountryClick(countryName, lat, lng);
      }}
      atmosphereColor="#8B5CF6"
      atmosphereAltitude={0.15}
    />
  );
}
