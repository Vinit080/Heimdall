import { useMemo, useState, useEffect } from 'react';
import { ComposableMap, Geographies, Geography, Sphere, Graticule } from 'react-simple-maps';
import { scaleLinear } from 'd3-scale';
import { Globe, Crosshair } from 'lucide-react';

const geoUrl = "https://unpkg.com/world-atlas@2.0.2/countries-110m.json";

// Map 2-letter ISO codes to names found in world-atlas@2 TopoJSON
const countryMap: Record<string, string> = {
  "US": "United States of America",
  "CN": "China",
  "RU": "Russia",
  "IR": "Iran",
  "KP": "North Korea",
  "BR": "Brazil",
  "DE": "Germany",
  "IN": "India",
  "NL": "Netherlands",
  "VN": "Vietnam"
};

interface GlobalThreatMapProps {
  data: { name: string; value: number }[];
}

export function GlobalThreatMap({ data }: GlobalThreatMapProps) {
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const dataMap = useMemo(() => {
    const map = new Map<string, number>();
    data.forEach((d) => {
      const topoName = countryMap[d.name] || d.name;
      map.set(topoName, d.value);
    });
    return map;
  }, [data]);

  const maxVal = Math.max(...data.map(d => d.value), 1);
  
  // Adaptive color scale for light and dark modes
  const colorScale = useMemo(() => {
    const baseColor = isDark ? "#1e293b" : "#cbd5e1";
    return scaleLinear<string>()
      .domain([0, maxVal])
      .range([baseColor, "#e11d48"]);
  }, [isDark, maxVal]);

  const defaultFill = isDark ? "#1e293b" : "#e2e8f0";
  const strokeColor = isDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.15)";
  const graticuleStroke = isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)";

  return (
    <div className="glass-panel tactical-corner p-5 w-full h-full flex flex-col justify-between">
      <div className="flex items-center justify-between pb-3 border-b border-border/60 mb-2">
        <div className="flex items-center gap-2">
          <Crosshair className="h-4 w-4 text-primary" />
          <h3 className="font-code text-xs font-bold uppercase tracking-wider text-foreground">
            GLOBAL THREAT RADAR // SECTOR MAP
          </h3>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
          <Globe className="h-3 w-3" />
          <span>PROJECTION: ORTHOGRAPHIC</span>
        </div>
      </div>

      <div className="flex-grow w-full h-[320px] relative flex items-center justify-center">
        <ComposableMap
          projectionConfig={{ scale: 140 }}
          width={800}
          height={400}
          style={{ width: "100%", height: "100%" }}
        >
          <Sphere stroke={graticuleStroke} strokeWidth={0.5} id="sphere" fill="transparent" />
          <Graticule stroke={graticuleStroke} strokeWidth={0.5} />
          
          <Geographies geography={geoUrl}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const geoName = geo.properties.name;
                const attackValue = dataMap.get(geoName) || 0;
                
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={attackValue > 0 ? colorScale(attackValue) : defaultFill}
                    stroke={strokeColor}
                    strokeWidth={0.5}
                    style={{
                      default: { outline: "none", transition: "fill 0.2s ease" },
                      hover: { fill: "#f43f5e", outline: "none", cursor: "crosshair" },
                      pressed: { outline: "none" },
                    }}
                  />
                );
              })
            }
          </Geographies>
        </ComposableMap>
      </div>
    </div>
  );
}
