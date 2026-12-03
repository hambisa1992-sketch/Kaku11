import { ArrowUpRight, BookOpen, BriefcaseBusiness, Building2, Compass, Factory, GitBranch, History, MapPinned, Users } from 'lucide-react';

type ExperienceRoute = 'intelligence' | 'national' | 'graph' | 'marketplace' | 'projects' | 'tourism' | 'domains';

type Props = { onNavigate: (route: ExperienceRoute) => void };

const pathways: Array<{ label: string; detail: string; route: ExperienceRoute; icon: typeof Compass }> = [
  { label: 'Places', detail: 'Regions and destinations', route: 'tourism', icon: MapPinned },
  { label: 'People', detail: 'Communities and livelihoods', route: 'national', icon: Users },
  { label: 'History', detail: 'Memory across time', route: 'national', icon: History },
  { label: 'Economy', detail: 'Indicators and industries', route: 'domains', icon: Building2 },
  { label: 'Trade', detail: 'Markets and exchange', route: 'marketplace', icon: BriefcaseBusiness },
  { label: 'Projects', detail: 'Development and geography', route: 'projects', icon: Factory },
  { label: 'Knowledge', detail: 'Evidence and connections', route: 'graph', icon: GitBranch },
  { label: 'Opportunities', detail: 'Explore market intelligence', route: 'marketplace', icon: BookOpen },
];

export function KakuConnectionExperience({ onNavigate }: Props) {
  return (
    <section className="kaku-connection-section" aria-labelledby="kaku-connection-title">
      <div className="kaku-connection-heading">
        <p className="kaku-section-kicker">The KAKU perspective</p>
        <h2 id="kaku-connection-title">One country. Connected knowledge.</h2>
        <p>Move between the places, people, history and economic systems that shape Ethiopia. Each pathway opens an existing KAKU section.</p>
      </div>

      <div className="kaku-network" aria-label="Interactive pathways through KAKU Ethiopia">
        <svg className="kaku-network-lines" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="kaku-network-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C19A52" stopOpacity=".16" />
              <stop offset="50%" stopColor="#4D8B70" stopOpacity=".72" />
              <stop offset="100%" stopColor="#C19A52" stopOpacity=".2" />
            </linearGradient>
          </defs>
          <g className="kaku-network-orbits" fill="none" stroke="url(#kaku-network-gradient)" strokeWidth="1.5">
            <path d="M500 310 L170 100 M500 310 L500 70 M500 310 L830 100 M500 310 L900 310 M500 310 L830 520 M500 310 L500 550 M500 310 L170 520 M500 310 L100 310" />
            <ellipse cx="500" cy="310" rx="355" ry="245" />
            <ellipse cx="500" cy="310" rx="235" ry="155" transform="rotate(-24 500 310)" />
          </g>
          <g className="kaku-network-pulse" fill="none" stroke="#C19A52" strokeWidth="2" strokeLinecap="round">
            <path d="M500 310 L170 100 M500 310 L500 70 M500 310 L830 100 M500 310 L900 310 M500 310 L830 520 M500 310 L500 550 M500 310 L170 520 M500 310 L100 310" />
          </g>
        </svg>

        <div className="kaku-network-core">
          <span className="kaku-network-core-mark">K</span>
          <strong>ETHIOPIA</strong>
          <span>See the connections</span>
        </div>

        {pathways.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              className={`kaku-network-node kaku-network-node-${index + 1}`}
              onClick={() => onNavigate(item.route)}
              aria-label={`Explore ${item.label}: ${item.detail}`}
            >
              <span className="kaku-network-node-icon"><Icon size={18} strokeWidth={1.8} /></span>
              <span className="kaku-network-node-copy">
                <strong>{item.label}</strong>
                <small>{item.detail}</small>
              </span>
              <ArrowUpRight className="kaku-network-node-arrow" size={15} />
            </button>
          );
        })}
      </div>
      <p className="kaku-network-footnote">Explore interconnected topics through KAKU’s existing sections and evidence tools.</p>
    </section>
  );
}
