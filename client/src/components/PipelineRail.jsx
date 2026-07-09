import { TRACKERS } from './Sidebar';

export default function PipelineRail({ activeKey }) {
  return (
    <div className="rail">
      {TRACKERS.map((t, i) => (
        <div key={t.key} style={{ display: 'flex', alignItems: 'center' }}>
          <div className={`rail-step${t.key === activeKey ? ' active' : ''}`}>
            <span className="rail-num">{i + 1}</span>
            <span className="rail-label">{t.name}</span>
          </div>
          {i < TRACKERS.length - 1 && <div className="rail-connector" />}
        </div>
      ))}
    </div>
  );
}
