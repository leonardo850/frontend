import React, { useEffect, useRef, useState } from 'react';

export default function NewAppointmentForm({
  selectedDate,
  newAppt,
  setNewAppt,
  clientResults,
  handleSearchClient,
  handleSelectClient,
  shops,
  services,
  handleShopChange,
  handleCreateAppointment,
  submitting,
  onClose,
  professionals = [],
}) {
  const [searchTimeout, setSearchTimeout] = useState(null);
  const clientRef = useRef(null);
  const shopRef = useRef(null);
  const serviceRef = useRef(null);
  const notesRef = useRef(null);
  const professionalRef = useRef(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!newAppt.user_id) clientRef.current?.focus();
      else if (!newAppt.barbershop_id) shopRef.current?.focus();
      else if (!newAppt.service_id) serviceRef.current?.focus();
      else professionalRef.current?.focus();
    }, 120);
    return () => clearTimeout(timeout);
  }, [newAppt.user_id, newAppt.barbershop_id, newAppt.service_id, services.length]);

  const handleClientInputChange = (value) => {
    setNewAppt(prev => ({ ...prev, client_search: value, user_id: '' }));
    
    // Limpar timeout anterior
    if (searchTimeout) clearTimeout(searchTimeout);
    
    // Fazer busca com delay de 300ms
    if (value.trim()) {
      const timeout = setTimeout(() => {
        handleSearchClient();
      }, 300);
      setSearchTimeout(timeout);
    }
  };

  return (
    <div style={{ background: 'var(--dark2)', border: '1px solid var(--border)', borderRadius: 12, padding: 16, marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Novo agendamento</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>{selectedDate} às {newAppt.start_time}</div>
        </div>
        <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 16 }}>✕</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 12 }}>
        {[
          ['Cliente', !!newAppt.user_id],
          ['Barbearia', !!newAppt.barbershop_id],
          ['Serviço', !!newAppt.service_id],
          ['Confirmar', !!newAppt.user_id && !!newAppt.barbershop_id && !!newAppt.service_id],
        ].map(([label, complete], index) => (
          <div key={label} style={{ padding: '6px 4px', borderRadius: 6, textAlign: 'center', background: complete ? 'rgba(46,204,113,0.12)' : 'var(--dark3)', border: `1px solid ${complete ? 'rgba(46,204,113,0.35)' : 'var(--border)'}`, color: complete ? '#2ecc71' : 'var(--muted)', fontSize: 10 }}>
            {index + 1}. {label}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ position: 'relative' }}>
          <input ref={clientRef} className="input-field" placeholder="1. Buscar cliente por nome ou email..."
            value={newAppt.client_search}
            onChange={e => handleClientInputChange(e.target.value)}
            style={{ width: '100%', padding: '12px 14px', fontSize: 14 }} />
          {clientResults.length > 0 && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--dark3)', border: '1px solid var(--border)', borderRadius: '0 0 8px 8px', zIndex: 10, maxHeight: 160, overflowY: 'auto' }}>
              {clientResults.map(c => (
                <button key={c.id} onClick={() => handleSelectClient(c)}
                  style={{ display: 'block', width: '100%', padding: '10px 14px', background: 'transparent', border: 'none', color: 'var(--text)', textAlign: 'left', cursor: 'pointer', fontSize: 13, borderBottom: '1px solid var(--border)' }}>
                  {c.name} — {c.email}
                </button>
              ))}
            </div>
          )}
        </div>
        {shops.length === 1 ? (
          <div style={{ padding: '12px 14px', background: 'var(--dark3)', border: '1px solid var(--border)', borderRadius: 8 }}>
            <div style={{ color: 'var(--muted)', fontSize: 11 }}>Estabelecimento</div>
            <div style={{ fontWeight: 700, marginTop: 3 }}>{shops[0].name}</div>
          </div>
        ) : (
          <select ref={shopRef} className="input-field" style={{ padding: '12px 14px', fontSize: 14 }}
            value={newAppt.barbershop_id} onChange={e => handleShopChange(e.target.value)}>
            <option value="">Barbearia</option>
            {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <select ref={serviceRef} className="input-field" style={{ padding: '12px 14px', fontSize: 14 }}
          value={newAppt.service_id} onChange={e => setNewAppt(prev => ({ ...prev, service_id: e.target.value }))}
          disabled={!services.length}>
          <option value="">{services.length ? 'Serviço' : 'Nenhum serviço cadastrado'}</option>
          {services.map(s => <option key={s.id} value={s.id}>{s.name} — R${s.price}</option>)}
        </select>
        {!services.length && (
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: -4 }}>Cadastre serviços para esta barbearia antes de criar agendamentos.</div>
        )}
        {professionals.length > 0 && (
          <select ref={professionalRef} className="input-field" style={{ padding: '12px 14px', fontSize: 14 }}
            value={newAppt.barber_id || ''} onChange={e => setNewAppt(prev => ({ ...prev, barber_id: e.target.value }))}>
            <option value="">Profissional (opcional)</option>
            {professionals
              .filter(p => !newAppt.service_id || p.service_ids?.includes(newAppt.service_id))
              .map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
        <input ref={notesRef} className="input-field" placeholder="Observações (opcional)" value={newAppt.notes}
          onChange={e => setNewAppt(prev => ({ ...prev, notes: e.target.value }))}
          style={{ width: '100%', padding: '12px 14px', fontSize: 14 }} />
        <button className="btn-primary" disabled={submitting} onClick={handleCreateAppointment}
          style={{ padding: '12px', fontSize: 14 }}>
          {submitting ? 'AGENDANDO...' : 'CONFIRMAR AGENDAMENTO'}
        </button>
      </div>
    </div>
  );
}
