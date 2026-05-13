import React, { useState, useRef } from 'react';
import { useSerial } from './hooks/useSerial';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { 
  Zap, Activity, Battery, Power, Settings2, Cable, 
  Wifi, WifiOff, Cpu, AlertCircle, Download, FileText, Banknote
} from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import './index.css';

const KPICard = ({ title, value, unit, icon: Icon, colorClass, gradient }) => (
  <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', overflow: 'hidden' }}>
    <div style={{
      position: 'absolute',
      top: '-20px',
      right: '-20px',
      width: '100px',
      height: '100px',
      background: gradient,
      filter: 'blur(40px)',
      opacity: 0.4,
      borderRadius: '50%'
    }} />
    
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ color: 'var(--text-muted)', fontSize: '1.1rem', fontWeight: 500 }}>{title}</span>
      <div className={colorClass} style={{ padding: '8px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)' }}>
        <Icon size={24} />
      </div>
    </div>
    
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
      <span style={{ fontSize: '2.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
        {value !== undefined && value !== null ? Number(value).toFixed(2) : '--'}
      </span>
      <span style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>{unit}</span>
    </div>
  </div>
);

function App() {
  const { connected, data, history, connect, disconnect } = useSerial();
  const [phase, setPhase] = useState('Resistive');
  const printRef = useRef(null);

  const generatePDF = async () => {
    if (!printRef.current) return;
    
    try {
      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        backgroundColor: '#0f172a',
        windowWidth: printRef.current.scrollWidth,
        windowHeight: printRef.current.scrollHeight
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Power_Quality_Report_${phase}_Load.pdf`);
    } catch (err) {
      console.error("Error generating PDF", err);
      alert("Failed to generate PDF. Check console for details.");
    }
  };

  return (
    <div style={{ padding: '32px', maxWidth: '1600px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Header Section */}
      <header className="glass-panel" style={{ 
        padding: '24px 32px', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        borderLeft: connected ? '4px solid var(--accent-green)' : '4px solid var(--accent-pink)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <div style={{ 
            background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-cyan))',
            padding: '12px',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(6, 182, 212, 0.4)'
          }}>
            <Cpu size={32} color="white" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 700, margin: 0, background: 'linear-gradient(to right, #fff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Power Quality Dashboard
            </h1>
            <p style={{ color: 'var(--text-muted)', margin: '4px 0 0 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {connected ? <><Wifi size={14} color="var(--accent-green)" /> Synchronizing Live Data</> : <><WifiOff size={14} color="var(--accent-pink)" /> Disconnected from source</>}
            </p>
          </div>
        </div>

        {/* Phase Selector Tabs */}
        <div className="phase-tabs">
          {['Resistive', 'Inductive', 'Capacitive'].map(p => (
            <div 
              key={p} 
              className={`phase-tab ${phase === p ? 'active' : ''}`}
              onClick={() => setPhase(p)}
            >
              {p} Load
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '16px' }}>
          {connected && history.length > 0 && (
            <button 
              onClick={generatePDF}
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: 'white',
                padding: '12px 24px',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.3s ease'
              }}
            >
              <Download size={20} />
              Export PDF
            </button>
          )}

          <button 
            onClick={connected ? disconnect : connect}
            className={connected ? '' : 'pulse-button'}
            style={{
              background: connected ? 'rgba(236, 72, 153, 0.1)' : 'linear-gradient(135deg, var(--accent-blue), var(--accent-cyan))',
              border: connected ? '1px solid var(--accent-pink)' : 'none',
              color: connected ? 'var(--accent-pink)' : 'white',
              padding: '12px 28px',
              borderRadius: '12px',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.3s ease'
            }}
          >
            {connected ? <Cable size={20} /> : <Zap size={20} />}
            {connected ? 'Disconnect' : 'Connect Arduino'}
          </button>
        </div>
      </header>

      {/* Main Content - Wrapped in a ref for PDF generation */}
      {!connected && history.length === 0 ? (
        <div className="glass-panel" style={{ padding: '64px', textAlign: 'center', marginTop: '40px' }}>
          <div style={{ background: 'rgba(255,255,255,0.05)', width: '80px', height: '80px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px auto' }}>
            <AlertCircle size={40} color="var(--text-muted)" />
          </div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '16px' }}>No Data Source Connected</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '400px', margin: '0 auto' }}>
            Please connect your Arduino to view and export power analysis data for the {phase} Load.
          </p>
        </div>
      ) : (
        <div ref={printRef} className="print-container" style={{ display: 'flex', flexDirection: 'column', gap: '32px', borderRadius: '20px' }}>
          
          <div style={{ marginBottom: '-10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 8px' }}>
             <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-main)' }}>
               {phase} Load Analysis
             </h2>
             <span style={{ color: 'var(--text-muted)' }}>{new Date().toLocaleString()}</span>
          </div>

          {/* KPIs Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
            <KPICard 
              title="Voltage RMS" value={data?.voltage} unit="V" icon={Zap} 
              colorClass="text-accent-yellow" gradient="var(--accent-yellow)" 
            />
            <KPICard 
              title="Current RMS" value={data?.current} unit="A" icon={Activity} 
              colorClass="text-accent-blue" gradient="var(--accent-blue)" 
            />
            <KPICard 
              title="Power Factor" value={data?.pf} unit="PF" icon={Settings2} 
              colorClass="text-accent-purple" gradient="var(--accent-purple)" 
            />
            <KPICard 
              title="Apparent Power" value={data?.apparentPower} unit="VA" icon={Power} 
              colorClass="text-accent-cyan" gradient="var(--accent-cyan)" 
            />
            <KPICard 
              title="Energy Consumption" value={data?.energy} unit="kWh" icon={FileText} 
              colorClass="text-accent-green" gradient="var(--accent-green)" 
            />
            <KPICard 
              title="Estimated Bill" value={data?.bill} unit="$" icon={Banknote} 
              colorClass="text-accent-pink" gradient="var(--accent-pink)" 
            />
          </div>

          {/* Charts Section */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
            
            {/* V/I Chart */}
            <div className="glass-panel" style={{ padding: '24px', height: '350px', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ marginBottom: '24px', fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={20} color="var(--accent-cyan)" /> Voltage & Current Trending
              </h3>
              <div style={{ flex: 1, minHeight: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                    <XAxis dataKey="time" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <YAxis yAxisId="left" stroke="var(--accent-yellow)" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <YAxis yAxisId="right" orientation="right" stroke="var(--accent-blue)" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{ background: 'var(--bg-dark)', border: '1px solid var(--glass-border)', borderRadius: '12px' }}
                      itemStyle={{ color: 'var(--text-main)' }}
                    />
                    <Line yAxisId="left" type="monotone" dataKey="voltage" stroke="var(--accent-yellow)" strokeWidth={3} dot={false} activeDot={{ r: 6 }} name="Voltage (V)" />
                    <Line yAxisId="right" type="monotone" dataKey="current" stroke="var(--accent-blue)" strokeWidth={3} dot={false} activeDot={{ r: 6 }} name="Current (A)" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Power Chart */}
            <div className="glass-panel" style={{ padding: '24px', height: '350px', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ marginBottom: '24px', fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Power size={20} color="var(--accent-green)" /> Power Flow Analysis
              </h3>
              <div style={{ flex: 1, minHeight: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <defs>
                      <linearGradient id="colorReal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-green)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="var(--accent-green)" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorReactive" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-pink)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="var(--accent-pink)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                    <XAxis dataKey="time" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <YAxis stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{ background: 'var(--bg-dark)', border: '1px solid var(--glass-border)', borderRadius: '12px' }}
                      itemStyle={{ color: 'var(--text-main)' }}
                    />
                    <Area type="monotone" dataKey="apparentPower" stroke="var(--accent-cyan)" fill="none" strokeWidth={2} name="Apparent (VA)" />
                    <Area type="monotone" dataKey="realPower" stroke="var(--accent-green)" fillOpacity={1} fill="url(#colorReal)" strokeWidth={2} name="Real (W)" />
                    <Area type="monotone" dataKey="reactivePower" stroke="var(--accent-pink)" fillOpacity={1} fill="url(#colorReactive)" strokeWidth={2} name="Reactive (VAR)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default App;
