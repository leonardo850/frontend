import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import api, { authAPI } from '../lib/api';
import { validateEmail, validatePassword, passwordStrength, PASSWORD_HINTS } from '../utils/authValidation';
import SignupSteps from '../components/SignupSteps';

export default function LoginPage({ navigate }) {
  const { user, isCompany, login, register, logout, updateProfile } = useAuth();
  const [tab, setTab] = useState('login');
  const [useNewSignup, setUseNewSignup] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', phone: '', zipCode: '', gender: '', address: '', number: '', complement: '', city: '', state: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cepLoading, setCepLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [emailValid, setEmailValid] = useState(null);
  const [pwdStrength, setPwdStrength] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2600); };
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const buscarCep = async (cep) => {
    const cleaned = cep.replace(/\D/g, '');
    if (cleaned.length !== 8) return;
    setCepLoading(true);
    setError('');
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleaned}/json/`);
      if (!res.ok) throw new Error('Falha na busca');
      const data = await res.json();
      if (data.erro) {
        setError('CEP não encontrado');
        return;
      }
      setForm(f => ({
        ...f,
        address: data.logradouro || f.address,
        city: data.localidade || f.city,
        state: data.uf || f.state,
      }));
    } catch {
      setError('Erro ao buscar o CEP');
    } finally {
      setCepLoading(false);
    }
  };

  const handleSubmit = async () => {
    setError(''); setLoading(true);
    try {
      if (tab === 'login') {
        const result = await login(form.email.trim(), form.password);
        const nextIsCompany = result?.user?.isCompany ?? isCompany;
        showToast('✅ Bem-vindo!');
        setTimeout(() => navigate(nextIsCompany ? 'company' : 'home'), 1000);
      } else {
        if (!String(form.name || '').trim()) { setError('O campo "Nome" é obrigatório'); setLoading(false); return; }
        if (!String(form.email || '').trim()) { setError('O campo "E-mail" é obrigatório'); setLoading(false); return; }
        const emailCheck = validateEmail(form.email);
        if (!emailCheck.ok) { setError(emailCheck.msg); setLoading(false); return; }
        if (!String(form.password || '').trim()) { setError('O campo "Senha" é obrigatória'); setLoading(false); return; }
        const pwdCheck = validatePassword(form.password);
        if (!pwdCheck.ok) { setError(pwdCheck.msg); setLoading(false); return; }
        if (!String(form.confirmPassword || '').trim()) { setError('O campo "Confirmar senha" é obrigatório'); setLoading(false); return; }
        if (form.password !== form.confirmPassword) { setError('As senhas não coincidem'); setLoading(false); return; }
        if (!String(form.phone || '').trim()) { setError('O campo "Celular" é obrigatório'); setLoading(false); return; }
        if (!String(form.gender || '').trim()) { setError('O campo "Sexo" é obrigatório'); setLoading(false); return; }
        if (!String(form.zipCode || '').trim()) { setError('O campo "CEP" é obrigatório'); setLoading(false); return; }
        if (!String(form.address || '').trim()) { setError('O campo "Endereço" é obrigatório'); setLoading(false); return; }
        if (!String(form.city || '').trim()) { setError('O campo "Cidade" é obrigatório'); setLoading(false); return; }
        if (!String(form.state || '').trim()) { setError('O campo "Estado" é obrigatório'); setLoading(false); return; }
        const extraData = { address: form.address, number: form.number, complement: form.complement, city: form.city, state: form.state, zip_code: form.zipCode, gender: form.gender };
        await register(form.name, emailCheck.value, form.password, form.phone, extraData);
        showToast('✅ Bem-vindo à Lebux!');
        setTimeout(() => navigate('home'), 1000);
      }
    } catch (err) {
      setError(tab === 'login' ? 'E-mail, CNPJ ou senha incorretos' : (err.response?.data?.error || 'Erro ao criar conta. Tente novamente.'));
    }
    setLoading(false);
  };

  const handleSignupComplete = async (signupData) => {
    setLoading(true);
    setError('');
    try {
      const registerData = {
        name: signupData.name,
        email: signupData.email,
        password: signupData.password,
        phone: signupData.phone,
        companyType: signupData.companyType,
        address: signupData.address,
        number: signupData.number,
        complement: signupData.complement,
        city: signupData.city,
        state: signupData.state,
        zip_code: signupData.zipCode,
        gender: signupData.gender,
      };

      // Se for empresa, adicionar dados da empresa
      if (signupData.companyType !== 'none') {
        registerData.cnpj = signupData.cnpj.replace(/\D/g, '');
        registerData.services = signupData.services;
      }

      await register(signupData.name, signupData.email, signupData.password, signupData.phone, registerData);
      showToast('✅ Bem-vindo à Lebux!');
      setTimeout(() => navigate(signupData.companyType !== 'none' ? 'company' : 'home'), 1000);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao criar conta. Tente novamente.');
    }
    setLoading(false);
  };

  const [showChangePwd, setShowChangePwd] = useState(false);
  const [pwdForm, setPwdForm] = useState({ current: '', newPwd: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [activeProfileTab, setActiveProfileTab] = useState('dados');
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    number: user?.number || '',
    complement: user?.complement || '',
    city: user?.city || '',
    state: user?.state || '',
    zip_code: user?.zip_code || '',
    gender: user?.gender || '',
    email: user?.email || '',
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [professionals, setProfessionals] = useState([]);
  const [ownedShops, setOwnedShops] = useState([]);
  const [companyServices, setCompanyServices] = useState([]);
  const [professionalForm, setProfessionalForm] = useState({ name: '', cpf: '', birth_date: '', document_data: '', document_name: '', document_type: '', bio: '', barbershop_id: '', service_ids: [] });
  const [professionalLoading, setProfessionalLoading] = useState(false);
  const [showProfessionalForm, setShowProfessionalForm] = useState(false);
  const [showServiceCatalog, setShowServiceCatalog] = useState(false);
  const [serviceCatalog, setServiceCatalog] = useState([]);
  const [activeCompanyServices, setActiveCompanyServices] = useState([]);
  const [selectedCatalogIds, setSelectedCatalogIds] = useState([]);
  const [serviceRequest, setServiceRequest] = useState({ name: '', description: '', category: 'outro', suggested_price: '', suggested_duration: '' });
  const [supportAdmin, setSupportAdmin] = useState({ name: 'LebuxApp', email: 'lebuxapp@gmail.com' });

  useEffect(() => {
    if (!isCompany || !user) return;

    Promise.all([
      api.get('/api/company/barbershops'),
      api.get('/api/company/professionals'),
      api.get('/api/company/services/catalog'),
      api.get('/api/company/services'),
      api.get('/api/company/support'),
    ]).then(async ([shopsRes, professionalsRes, catalogRes, servicesRes, supportRes]) => {
      const shops = shopsRes.data?.barbershops || [];
      setOwnedShops(shops);
      setProfessionals(professionalsRes.data?.professionals || []);
      setServiceCatalog(catalogRes.data?.catalog || []);
      setActiveCompanyServices(servicesRes.data?.services || []);
      if (supportRes.data?.support) setSupportAdmin(supportRes.data.support);

      if (shops.length === 1) {
        setProfessionalForm(prev => ({ ...prev, barbershop_id: shops[0].id }));
        const servicesRes = await api.get(`/api/barbershops/${shops[0].id}`);
        setCompanyServices(servicesRes.data?.services || []);
      }
    }).catch(() => {
      setOwnedShops([]);
      setProfessionals([]);
      setCompanyServices([]);
      setServiceCatalog([]);
      setActiveCompanyServices([]);
    });
  }, [isCompany, user]);

  useEffect(() => {
    const openHelp = () => {
      if (isCompany) setActiveProfileTab('ajuda');
    };
    window.addEventListener('lebux-open-help', openHelp);
    return () => window.removeEventListener('lebux-open-help', openHelp);
  }, [isCompany]);

  useEffect(() => {
    if (!professionalForm.barbershop_id) return;
    api.get(`/api/barbershops/${professionalForm.barbershop_id}`)
      .then(({ data }) => setCompanyServices(data?.services || []))
      .catch(() => setCompanyServices([]));
  }, [professionalForm.barbershop_id]);

  const [profileError, setProfileError] = useState('');
  const [profileCepLoading, setProfileCepLoading] = useState(false);

  const buscarCepProfile = async (cep) => {
    const cleaned = cep.replace(/\D/g, '');
    if (cleaned.length !== 8) return;
    setProfileCepLoading(true);
    setProfileError('');
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleaned}/json/`);
      if (!res.ok) throw new Error('Falha na busca');
      const data = await res.json();
      if (data.erro) {
        setProfileError('CEP não encontrado');
        return;
      }
      setProfileForm(f => ({
        ...f,
        address: data.logradouro || f.address,
        city: data.localidade || f.city,
        state: data.uf || f.state,
      }));
    } catch {
      setProfileError('Erro ao buscar o CEP');
    } finally {
      setProfileCepLoading(false);
    }
  };

  if (useNewSignup) {
    return <SignupSteps onComplete={handleSignupComplete} onCancel={() => setUseNewSignup(false)} defaultCompanyType="barbershop" />;
  }

  if (user) {
    if (isCompany) {
      return (
        <div className="page" style={{ padding: '20px' }}>
          <div style={{ padding: '0 0 20px', borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
            <div className="logo-text" style={{ fontSize: 24 }}>Perfil da Empresa</div>
          </div>

          <div style={{ background: 'var(--dark3)', borderRadius: 12, padding: '20px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Bebas Neue, sans-serif', fontSize: 24, color: '#0F0F0F', flexShrink: 0 }}>
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 17 }}>{user.name}</div>
              <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>{user.email}</div>
              <div style={{ color: 'var(--gold)', fontSize: 12, marginTop: 6 }}>Conta empresarial</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
            <button className="btn-primary" onClick={() => navigate('company', { tab: 'appointments' })}>
              + Novo agendamento
            </button>
            <button className="btn-outline" onClick={() => navigate('company')}>
              Painel da empresa
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {[
              { id: 'dados', label: 'Dados da empresa' },
              { id: 'profissionais', label: 'Profissionais' },
              { id: 'servicos', label: 'Serviços' },
              { id: 'agenda', label: 'Agendamentos' },
              { id: 'ajuda', label: 'Ajuda' },
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveProfileTab(tab.id)}
                style={{ flex: 1, padding: '11px 10px', borderRadius: 8, border: `1px solid ${activeProfileTab === tab.id ? 'var(--gold)' : 'var(--border)'}`, background: activeProfileTab === tab.id ? 'var(--gold)' : 'var(--dark2)', color: activeProfileTab === tab.id ? '#0F0F0F' : 'var(--text)', fontWeight: 600, cursor: 'pointer' }}>
                {tab.label}
              </button>
            ))}
          </div>

          {activeProfileTab === 'dados' ? (
            <div style={{ background: 'var(--dark3)', borderRadius: 12, padding: 16, marginBottom: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {[
                  ['Razão social', user.name],
                  ['CNPJ', user.cnpj || 'Não informado'],
                  ['E-mail', user.email],
                  ['Telefone', user.phone || 'Não informado'],
                  ['CEP', user.zip_code || 'Não informado'],
                  ['Estado', user.state || 'Não informado'],
                  ['Cidade', user.city || 'Não informada'],
                  ['Endereço', [user.address, user.number].filter(Boolean).join(', ') || 'Não informado'],
                  ['Complemento', user.complement || 'Não informado'],
                ].map(([label, value]) => (
                  <div key={label} style={{ minWidth: 0, gridColumn: label === 'Endereço' || label === 'E-mail' ? '1 / -1' : undefined }}>
                    <div style={{ color: 'var(--muted)', fontSize: 11, marginBottom: 3 }}>{label}</div>
                    <div style={{ fontSize: 14, overflowWrap: 'anywhere' }}>{value}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="btn-primary" style={{ flex: 1 }} onClick={() => {
                  setProfileForm(f => ({
                    ...f,
                    name: user.name || '',
                    email: user.email || '',
                    phone: user.phone || '',
                    zip_code: user.zip_code || '',
                    address: user.address || '',
                    number: user.number || '',
                    complement: user.complement || '',
                    city: user.city || '',
                    state: user.state || '',
                  }));
                  setActiveProfileTab('dados-edit');
                }}>Editar dados</button>
              </div>
            </div>
          ) : activeProfileTab === 'dados-edit' ? (
            <div style={{ background: 'var(--dark3)', borderRadius: 12, padding: 16, marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className="input-field" placeholder="Razão social" value={profileForm.name} onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))} />
              <input className="input-field" placeholder="E-mail comercial" value={profileForm.email} onChange={e => setProfileForm(f => ({ ...f, email: e.target.value }))} />
              <input className="input-field" placeholder="Telefone comercial" value={profileForm.phone} onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))} />
              <input className="input-field" placeholder="CEP" value={profileForm.zip_code} onChange={e => {
                const next = e.target.value;
                setProfileForm(f => ({ ...f, zip_code: next }));
                if (next.replace(/\D/g, '').length === 8) buscarCepProfile(next);
              }} />
              <input className="input-field" placeholder="Endereço" value={profileForm.address} onChange={e => setProfileForm(f => ({ ...f, address: e.target.value }))} />
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input-field" placeholder="Número" value={profileForm.number} onChange={e => setProfileForm(f => ({ ...f, number: e.target.value }))} style={{ flex: '0 0 100px' }} />
                <input className="input-field" placeholder="Complemento" value={profileForm.complement} onChange={e => setProfileForm(f => ({ ...f, complement: e.target.value }))} style={{ flex: 1 }} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input-field" placeholder="Cidade" value={profileForm.city} onChange={e => setProfileForm(f => ({ ...f, city: e.target.value }))} style={{ flex: 1 }} />
                <input className="input-field" placeholder="UF" value={profileForm.state} onChange={e => setProfileForm(f => ({ ...f, state: e.target.value.toUpperCase() }))} style={{ flex: '0 0 100px' }} maxLength={2} />
              </div>
              {profileError && <div className="error-msg" style={{ margin: 0 }}>{profileError}</div>}
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-outline" style={{ flex: 1 }} onClick={() => setActiveProfileTab('dados')}>Cancelar</button>
                <button className="btn-primary" style={{ flex: 1 }} disabled={profileLoading} onClick={async () => {
                  setProfileError('');
                  if (!profileForm.name.trim() || !profileForm.email.trim() || !profileForm.phone.trim()) {
                    setProfileError('Nome, e-mail e telefone são obrigatórios');
                    return;
                  }
                  setProfileLoading(true);
                  try {
                    const payload = { name: profileForm.name, email: profileForm.email, phone: profileForm.phone };
                    ['address', 'number', 'complement', 'city', 'state', 'zip_code'].forEach(field => {
                      if (profileForm[field]) payload[field] = profileForm[field];
                    });
                    await updateProfile(payload);
                    setActiveProfileTab('dados');
                    window.location.reload();
                  } catch (err) {
                    setProfileError(err?.response?.data?.error || 'Erro ao atualizar dados da empresa');
                  }
                  setProfileLoading(false);
                }}>{profileLoading ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}</button>
              </div>
            </div>
          ) : activeProfileTab === 'profissionais' ? (
            <div style={{ background: 'var(--dark3)', borderRadius: 12, padding: 16, marginBottom: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 12 }}>Equipe da barbearia</div>

              {professionals.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                  {professionals.map(professional => (
                    <div key={professional.id} style={{ background: 'var(--dark2)', border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 700 }}>{professional.name}</div>
                          {professional.bio && <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 3 }}>{professional.bio}</div>}
                          <div style={{ color: 'var(--gold)', fontSize: 12, marginTop: 6 }}>
                            {companyServices.filter(service => professional.service_ids?.includes(service.id)).map(service => service.name).join(' · ') || 'Nenhum serviço vinculado'}
                          </div>
                        </div>
                        <button className="btn-outline" style={{ color: 'var(--red)', borderColor: 'rgba(231,76,60,0.3)', padding: '8px 10px', height: 'fit-content' }} onClick={async () => {
                          if (!window.confirm(`Remover ${professional.name}?`)) return;
                          try {
                            await api.delete(`/api/company/professionals/${professional.id}`);
                            setProfessionals(prev => prev.filter(item => item.id !== professional.id));
                          } catch (err) {
                            setProfileError(err?.response?.data?.error || 'Erro ao remover profissional');
                          }
                        }}>Remover</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {ownedShops.length === 0 ? (
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>Cadastre uma barbearia na conta empresarial antes de adicionar profissionais.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {ownedShops.length > 1 && (
                    <select className="input-field" value={professionalForm.barbershop_id} onChange={e => setProfessionalForm(prev => ({ ...prev, barbershop_id: e.target.value, service_ids: [] }))}>
                      <option value="">Selecione o estabelecimento</option>
                      {ownedShops.map(shop => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
                    </select>
                  )}
                  <details open={showProfessionalForm} onToggle={e => setShowProfessionalForm(e.currentTarget.open)} style={{ border: '1px solid var(--border)', borderRadius: 8, background: 'var(--dark2)' }}>
                    <summary className="btn-primary" style={{ listStyle: 'none', cursor: 'pointer', padding: '12px 14px', textAlign: 'center', borderRadius: 8 }}>+ Adicionar profissional</summary>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 9, padding: 12 }}>
                      <input className="input-field" placeholder="Nome completo" value={professionalForm.name} onChange={e => setProfessionalForm(prev => ({ ...prev, name: e.target.value }))} />
                      <input className="input-field" placeholder="CPF" inputMode="numeric" value={professionalForm.cpf} onChange={e => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 11);
                        const masked = digits.length > 9
                          ? `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
                          : digits.length > 6
                            ? `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
                            : digits.length > 3
                              ? `${digits.slice(0, 3)}.${digits.slice(3)}`
                              : digits;
                        setProfessionalForm(prev => ({ ...prev, cpf: masked }));
                      }} />
                      <label style={{ color: 'var(--muted)', fontSize: 12 }}>
                        Data de nascimento
                        <input className="input-field" type="date" value={professionalForm.birth_date} max={new Date().toISOString().split('T')[0]} onChange={e => setProfessionalForm(prev => ({ ...prev, birth_date: e.target.value }))} style={{ marginTop: 5 }} />
                      </label>
                      <label style={{ color: 'var(--muted)', fontSize: 12 }}>
                        Documento pessoal digital (RG, CNH ou outro documento)
                        <input className="input-field" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={async e => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 8 * 1024 * 1024) {
                            setProfileError('Documento deve ter até 8 MB');
                            e.target.value = '';
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = () => setProfessionalForm(prev => ({
                            ...prev,
                            document_data: String(reader.result || ''),
                            document_name: file.name,
                            document_type: file.type,
                          }));
                          reader.readAsDataURL(file);
                        }} style={{ marginTop: 5 }} />
                      </label>
                      {professionalForm.document_name && <div style={{ color: 'var(--gold)', fontSize: 12 }}>Documento selecionado: {professionalForm.document_name}</div>}
                      <input className="input-field" placeholder="Especialidade ou descrição profissional" value={professionalForm.bio} onChange={e => setProfessionalForm(prev => ({ ...prev, bio: e.target.value }))} />
                    </div>

                  {showProfessionalForm && companyServices.length > 0 && (
                    <div>
                      <div style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 7 }}>Serviços realizados</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 7 }}>
                        {companyServices.map(service => {
                          const checked = professionalForm.service_ids.includes(service.id);
                          return (
                            <button key={service.id} type="button" onClick={() => setProfessionalForm(prev => ({
                              ...prev,
                              service_ids: checked ? prev.service_ids.filter(id => id !== service.id) : [...prev.service_ids, service.id],
                            }))} style={{ textAlign: 'left', padding: '9px 10px', borderRadius: 8, border: `1px solid ${checked ? 'var(--gold)' : 'var(--border)'}`, background: checked ? 'rgba(212,175,55,0.12)' : 'var(--dark2)', color: 'var(--text)', cursor: 'pointer', fontSize: 12 }}>
                              {checked ? '✓ ' : ''}{service.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {showProfessionalForm && profileError && <div className="error-msg" style={{ margin: 0 }}>{profileError}</div>}
                  {showProfessionalForm && <button className="btn-primary" disabled={professionalLoading} onClick={async () => {
                    setProfileError('');
                    if (!professionalForm.name.trim()) { setProfileError('Informe o nome completo do profissional'); return; }
                    if (professionalForm.cpf.replace(/\D/g, '').length !== 11) { setProfileError('Informe o CPF do profissional'); return; }
                    if (!professionalForm.birth_date) { setProfileError('Informe a data de nascimento'); return; }
                    if (!professionalForm.document_data) { setProfileError('Inclua o documento pessoal digital'); return; }
                    if (!professionalForm.barbershop_id) { setProfileError('Selecione o estabelecimento'); return; }
                    setProfessionalLoading(true);
                    try {
                      const { data } = await api.post('/api/company/professionals', professionalForm);
                      setProfessionals(prev => [...prev, data.professional]);
                      setProfessionalForm({ name: '', cpf: '', birth_date: '', document_data: '', document_name: '', document_type: '', bio: '', barbershop_id: professionalForm.barbershop_id, service_ids: [] });
                      setShowProfessionalForm(false);
                    } catch (err) {
                      setProfileError(err?.response?.data?.error || 'Erro ao cadastrar profissional');
                    }
                    setProfessionalLoading(false);
                  }}>{professionalLoading ? 'CADASTRANDO...' : 'CADASTRAR PROFISSIONAL'}</button>}
                  </details>
                </div>
              )}
            </div>
          ) : activeProfileTab === 'servicos' ? (
            <div style={{ background: 'var(--dark3)', borderRadius: 12, padding: 16, marginBottom: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Serviços da barbearia</div>

              {activeCompanyServices.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 14 }}>
                  {activeCompanyServices.map(service => (
                    <div key={service.id} style={{ background: 'var(--dark2)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px', fontSize: 12 }}>
                      <strong>{service.name}</strong> · R$ {Number(service.price).toFixed(2)} · {service.duration_minutes} min
                    </div>
                  ))}
                </div>
              )}

              <details open={showServiceCatalog} onToggle={e => setShowServiceCatalog(e.currentTarget.open)} style={{ border: '1px solid var(--border)', borderRadius: 8, background: 'var(--dark2)', marginBottom: 12 }}>
                <summary className="btn-primary" style={{ listStyle: 'none', cursor: 'pointer', padding: '12px 14px', textAlign: 'center', borderRadius: 8 }}>+ Adicionar serviço</summary>
                <div style={{ padding: 12 }}>
                  <div style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 7 }}>Selecione os serviços disponíveis no sistema Lebux</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 7, marginBottom: 12 }}>
                {serviceCatalog.map(service => {
                  const checked = selectedCatalogIds.includes(service.id);
                  return (
                    <button key={service.id} type="button" onClick={() => setSelectedCatalogIds(prev => checked ? prev.filter(id => id !== service.id) : [...prev, service.id])}
                      style={{ textAlign: 'left', padding: '9px 10px', borderRadius: 8, border: `1px solid ${checked ? 'var(--gold)' : 'var(--border)'}`, background: checked ? 'rgba(212,175,55,0.12)' : 'var(--dark2)', color: 'var(--text)', cursor: 'pointer', fontSize: 12 }}>
                      {checked ? '✓ ' : ''}{service.name} · R$ {service.price}
                    </button>
                  );
                })}
              </div>

              <button className="btn-primary" style={{ width: '100%', marginBottom: 18 }} onClick={async () => {
                setProfileError('');
                if (!ownedShops.length) { setProfileError('Nenhum estabelecimento vinculado'); return; }
                if (!selectedCatalogIds.length) { setProfileError('Selecione pelo menos um serviço'); return; }
                try {
                  await api.post('/api/company/services/select', { barbershop_id: ownedShops[0].id, catalog_ids: selectedCatalogIds });
                  const { data } = await api.get('/api/company/services');
                  setActiveCompanyServices(data?.services || []);
                  setSelectedCatalogIds([]);
                  setShowServiceCatalog(false);
                  setProfileError('');
                } catch (err) {
                  setProfileError(err?.response?.data?.error || 'Erro ao atualizar serviços');
                }
                  }}>ADICIONAR SERVIÇOS</button>
                </div>
              </details>

              <details style={{ border: '1px solid var(--border)', borderRadius: 8, background: 'var(--dark2)', marginBottom: 12 }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, padding: '12px 14px' }}>Solicitar novo serviço à Lebux</summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 12px 12px' }}>
                  <input className="input-field" placeholder="Nome do serviço" value={serviceRequest.name} onChange={e => setServiceRequest(prev => ({ ...prev, name: e.target.value }))} />
                  <input className="input-field" placeholder="Descrição ou observação" value={serviceRequest.description} onChange={e => setServiceRequest(prev => ({ ...prev, description: e.target.value }))} />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="input-field" type="number" min="0" step="0.01" placeholder="Preço sugerido" value={serviceRequest.suggested_price} onChange={e => setServiceRequest(prev => ({ ...prev, suggested_price: e.target.value }))} style={{ flex: 1 }} />
                    <input className="input-field" type="number" min="1" placeholder="Duração em minutos" value={serviceRequest.suggested_duration} onChange={e => setServiceRequest(prev => ({ ...prev, suggested_duration: e.target.value }))} style={{ flex: 1 }} />
                  </div>
                  <button className="btn-outline" onClick={async () => {
                    setProfileError('');
                    if (!serviceRequest.name.trim()) { setProfileError('Informe o nome do serviço'); return; }
                    if (!ownedShops.length) { setProfileError('Nenhum estabelecimento vinculado'); return; }
                    try {
                      await api.post('/api/company/services/request', {
                        barbershop_id: ownedShops[0].id,
                        ...serviceRequest,
                      });
                      setServiceRequest({ name: '', description: '', category: 'outro', suggested_price: '', suggested_duration: '' });
                      setProfileError('Solicitação enviada à equipe Lebux!');
                    } catch (err) {
                      setProfileError(err?.response?.data?.error || 'Erro ao enviar solicitação');
                    }
                  }}>SOLICITAR CADASTRO</button>
                </div>
              </details>
            </div>
          ) : activeProfileTab === 'ajuda' ? (
            <div style={{ background: 'var(--dark3)', borderRadius: 12, padding: 16, marginBottom: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Central de Ajuda</div>
              {[
                ['Como faço para criar um novo agendamento?', 'Acesse o menu Agenda ou utilize o botão “Novo agendamento” no painel empresarial. Selecione a data no calendário, escolha um horário disponível e informe o cliente. Depois, selecione o serviço e o profissional responsável, se aplicável, revise as informações e confirme o agendamento.'],
                ['Como devo cadastrar profissionais da minha equipe?', 'Acesse Perfil > Profissionais e escolha “Adicionar profissional”. Informe o nome completo, CPF, data de nascimento, descrição profissional e o documento pessoal digital. Em seguida, selecione os serviços que esse profissional está autorizado a realizar. Os dados ficam vinculados ao seu estabelecimento.'],
                ['Como posso adicionar serviços ao meu estabelecimento?', 'Acesse Perfil > Serviços e clique em “Adicionar serviço”. O catálogo da Lebux será apresentado com os serviços já homologados. Selecione os itens desejados e confirme a inclusão. Os novos serviços passarão a aparecer nos agendamentos da empresa.'],
                ['O serviço que minha empresa oferece não aparece no catálogo?', 'Utilize o formulário “Solicitar novo serviço à Lebux” localizado em Perfil > Serviços. Informe o nome, descrição, preço sugerido e duração estimada. Nossa equipe avaliará a solicitação antes de disponibilizar o novo item no catálogo oficial.'],
                ['Como posso configurar os horários de funcionamento?', 'Entre em Painel da Empresa > Horários, selecione o estabelecimento e ajuste cada dia da semana. Defina os períodos de abertura e fechamento e salve as alterações antes de realizar novos agendamentos.'],
                ['Como entrar em contato com o suporte da Lebux?', 'Use esta Central de Ajuda para consultar os principais procedimentos. Para situações específicas, envie um e-mail ao administrador principal da Lebux. Inclua o nome da empresa, CNPJ e uma descrição detalhada do problema para um atendimento mais rápido.'],
              ].map(([question, answer]) => (
                <details key={question} style={{ background: 'var(--dark2)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 13px', marginBottom: 8 }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 13, lineHeight: 1.4 }}>{question}</summary>
                  <div style={{ color: 'var(--muted)', fontSize: 12, lineHeight: 1.7, marginTop: 9 }}>{answer}</div>
                </details>
              ))}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 12 }}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>Falar com o suporte Lebux</div>
                <div style={{ color: 'var(--muted)', fontSize: 12, lineHeight: 1.6 }}>Administrador principal: {supportAdmin.name}</div>
                <a href={`mailto:${supportAdmin.email}`} style={{ display: 'inline-block', marginTop: 10, color: 'var(--gold)', fontWeight: 700, textDecoration: 'none' }}>{supportAdmin.email}</a>
              </div>
            </div>
          ) : (
            <div style={{ background: 'var(--dark3)', borderRadius: 12, padding: 16, marginBottom: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Gerencie os horários da empresa</div>
              <div style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 14 }}>Crie agendamentos, consulte a agenda e organize os atendimentos das barbearias.</div>
              <button className="btn-primary" style={{ width: '100%' }} onClick={() => navigate('company', { tab: 'appointments' })}>Agendar horário</button>
            </div>
          )}

          <button className="btn-outline" style={{ marginTop: 12, color: 'var(--red)', borderColor: 'rgba(231,76,60,0.3)', width: '100%' }} onClick={() => { logout(); navigate('home'); }}>
            Sair da conta
          </button>
        </div>
      );
    }

    return (
      <div className="page" style={{ padding: '20px' }}>
        <div style={{ padding: '0 0 20px', borderBottom: '1px solid var(--border)', marginBottom: 24 }}>
          <div className="logo-text" style={{ fontSize: 24 }}>Meu Perfil</div>
        </div>
        <div style={{ background: 'var(--dark3)', borderRadius: 16, padding: '20px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Bebas Neue, sans-serif', fontSize: 22, color: '#0F0F0F' }}>
            {user.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 16 }}>{user.name}</div>
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>{user.email}</div>
            {user.phone && <div style={{ color: 'var(--muted)', fontSize: 13 }}>{user.phone}</div>}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          {[
            { id: 'dados', label: 'Meus dados' },
            { id: 'agenda', label: 'Agendamentos' },
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveProfileTab(tab.id)} style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: `1px solid ${activeProfileTab === tab.id ? 'var(--gold)' : 'var(--border)'}`, background: activeProfileTab === tab.id ? 'var(--gold)' : 'var(--dark2)', color: activeProfileTab === tab.id ? '#0F0F0F' : 'var(--text)', fontWeight: 600, cursor: 'pointer' }}>
              {tab.label}
            </button>
          ))}
        </div>

        {activeProfileTab === 'dados' ? (
          <div style={{ background: 'var(--dark3)', borderRadius: 12, padding: 16, marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input className="input-field" placeholder="Nome" value={profileForm.name} onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))} />
            <input className="input-field" placeholder="E-mail" value={profileForm.email} onChange={e => setProfileForm(f => ({ ...f, email: e.target.value }))} />
            <input className="input-field" placeholder="Celular" value={profileForm.phone} onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))} />
            <div style={{ position: 'relative' }}>
              <input className="input-field" placeholder="CEP" value={profileForm.zip_code} onChange={e => {
                const next = e.target.value;
                setProfileForm(f => ({ ...f, zip_code: next }));
                if (next.replace(/\D/g, '').length === 8) buscarCepProfile(next);
              }} style={{ flex: 1 }} />
              {profileCepLoading && <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--muted)' }}>Buscando...</div>}
            </div>
            <input className="input-field" placeholder="Endereço" value={profileForm.address} onChange={e => setProfileForm(f => ({ ...f, address: e.target.value }))} />
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="input-field" placeholder="Número" value={profileForm.number} onChange={e => setProfileForm(f => ({ ...f, number: e.target.value }))} style={{ flex: '0 0 100px' }} />
              <input className="input-field" placeholder="Complemento" value={profileForm.complement} onChange={e => setProfileForm(f => ({ ...f, complement: e.target.value }))} style={{ flex: 1 }} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="input-field" placeholder="Cidade" value={profileForm.city} onChange={e => setProfileForm(f => ({ ...f, city: e.target.value }))} style={{ flex: 1 }} />
              <input className="input-field" placeholder="Estado" value={profileForm.state} onChange={e => setProfileForm(f => ({ ...f, state: e.target.value.toUpperCase() }))} style={{ flex: '0 0 100px' }} />
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['masculino', 'feminino', 'indefinido'].map(g => (
                <button key={g} type="button" onClick={() => setProfileForm(f => ({ ...f, gender: g }))}
                  style={{ flex: '1 1 calc(33% - 8px)', background: profileForm.gender === g ? 'var(--gold)' : 'var(--dark2)', border: `1px solid ${profileForm.gender === g ? 'var(--gold)' : 'var(--border)'}`, borderRadius: 10, padding: '12px', cursor: 'pointer', color: profileForm.gender === g ? '#0F0F0F' : 'var(--text)', fontWeight: 600 }}>
                  {g === 'masculino' ? '👨 Masculino' : g === 'feminino' ? '👩 Feminino' : '⚪ Indefinido'}
                </button>
              ))}
            </div>
            {profileError && <div className="error-msg" style={{ margin: 0 }}>{profileError}</div>}
            <button className="btn-primary" disabled={profileLoading} onClick={async () => {
              setProfileError('');
              if (!String(profileForm.name || '').trim()) { setProfileError('O campo "Nome" é obrigatório'); return; }
              if (!String(profileForm.email || '').trim()) { setProfileError('O campo "E-mail" é obrigatório'); return; }
              if (!String(profileForm.phone || '').trim()) { setProfileError('O campo "Celular" é obrigatório'); return; }
              setProfileLoading(true);
              try {
                const payload = {
                  name: profileForm.name,
                  email: profileForm.email,
                  phone: profileForm.phone,
                };

                if (profileForm.address) payload.address = profileForm.address;
                if (profileForm.number) payload.number = profileForm.number;
                if (profileForm.complement) payload.complement = profileForm.complement;
                if (profileForm.city) payload.city = profileForm.city;
                if (profileForm.state) payload.state = profileForm.state;
                if (profileForm.zip_code) payload.zip_code = profileForm.zip_code;
                if (profileForm.gender) payload.gender = profileForm.gender;

                const result = await updateProfile(payload);
                const updatedUser = result?.user || { ...user, ...payload };
                localStorage.setItem('lebux_user', JSON.stringify(updatedUser));
                window.location.reload();
              } catch (err) {
                const message = err?.response?.data?.error || err?.message || 'Erro ao atualizar dados';
                setProfileError(message);
                console.error('Erro ao atualizar perfil:', err);
              }
              setProfileLoading(false);
            }}>{profileLoading ? 'SALVANDO...' : 'SALVAR DADOS'}</button>
          </div>
        ) : (
          [
            { icon: '📅', label: 'Meus Agendamentos', action: () => navigate('appointments') },
            { icon: '⭐', label: 'Minhas Avaliações', action: () => {} },
            { icon: '🎁', label: 'Meus Cupons', action: () => {} },
            { icon: '🔔', label: 'Notificações', action: () => {} },
          ].map((item, i) => (
            <button key={i} onClick={item.action}
              style={{ width: '100%', background: 'var(--dark2)', border: '1px solid var(--border)', borderRadius: 12, padding: '15px 16px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', color: 'var(--text)', fontFamily: 'DM Sans, sans-serif', fontSize: 14, marginBottom: 8, textAlign: 'left' }}>
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              <span style={{ color: 'var(--muted)' }}>›</span>
            </button>
          ))
        )}

        <button onClick={() => { setShowChangePwd(s => !s); setPwdError(''); }}
          style={{ width: '100%', background: 'var(--dark2)', border: '1px solid var(--border)', borderRadius: 12, padding: '15px 16px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', color: 'var(--text)', fontFamily: 'DM Sans, sans-serif', fontSize: 14, marginBottom: 8, textAlign: 'left' }}>
          <span style={{ fontSize: 18 }}>🔑</span>
          <span style={{ flex: 1 }}>Alterar senha</span>
          <span style={{ color: 'var(--muted)' }}>{showChangePwd ? '▲' : '▼'}</span>
        </button>
        {showChangePwd && (
          <div style={{ background: 'var(--dark3)', borderRadius: 12, padding: 16, marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input className="input-field" placeholder="Senha atual" type="password" value={pwdForm.current}
              onChange={e => setPwdForm(f => ({ ...f, current: e.target.value }))} />
            <input className="input-field" placeholder="Nova senha (mín. 8 caracteres)" type="password" value={pwdForm.newPwd}
              onChange={e => setPwdForm(f => ({ ...f, newPwd: e.target.value }))} />
            {pwdError && <div className="error-msg" style={{ margin: 0 }}>{pwdError}</div>}
            <button className="btn-primary" disabled={pwdLoading} onClick={async () => {
              setPwdError('');
              if (!pwdForm.current || !pwdForm.newPwd) { setPwdError('Preencha ambos os campos'); return; }
              if (pwdForm.newPwd.length < 8) { setPwdError('Mínimo 8 caracteres'); return; }
              setPwdLoading(true);
              try {
                await authAPI.changePassword({ current_password: pwdForm.current, new_password: pwdForm.newPwd });
                showToast('✅ Senha alterada!');
                setPwdForm({ current: '', newPwd: '' });
                setShowChangePwd(false);
              } catch (err) {
                setPwdError(err.response?.data?.error || 'Erro ao alterar senha');
              }
              setPwdLoading(false);
            }}>{pwdLoading ? 'ALTERANDO...' : 'SALVAR'}</button>
          </div>
        )}

        <button className="btn-outline" style={{ marginTop: 12, color: 'var(--red)', borderColor: 'rgba(231,76,60,0.3)' }} onClick={() => { logout(); navigate('home'); }}>
          Sair da conta
        </button>
      </div>
    );
  }

  return (
    <div className="page" style={{ padding: '40px 20px 20px' }}>
      {toast && <div className="toast-msg">{toast}</div>}

      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div className="logo-text" style={{ fontSize: 40 }}>LE<span>BUX</span></div>
        <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>A barbearia mais próxima de você</div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', background: 'var(--dark3)', borderRadius: 10, padding: 4, marginBottom: 24 }}>
        {['login', 'register'].map(t => (
          <button key={t} onClick={() => { setTab(t); setError(''); }}
            style={{ flex: 1, background: tab === t ? 'var(--surface)' : 'transparent', border: 'none', borderRadius: 8, padding: '10px', color: tab === t ? 'var(--text)' : 'var(--muted)', fontSize: 14, fontWeight: tab === t ? 600 : 400, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', transition: '.2s' }}>
            {t === 'login' ? 'Entrar' : 'Cadastrar'}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {tab === 'register' && (
          <input className="input-field" placeholder="Nome completo" value={form.name}
            onChange={e => set('name', e.target.value)} />
        )}

        <div style={{ position: 'relative' }}>
          <input className="input-field"
            placeholder={tab === 'login' ? 'Email ou CNPJ' : 'Email'}
            type="text"
            value={form.email}
            onChange={e => {
              const raw = e.target.value;
              const norm = raw.trim();
              set('email', tab === 'login' ? norm : norm);
              if (tab === 'register') {
                const res = validateEmail(norm.toLowerCase());
                setEmailValid(res.ok ? true : res.msg);
              }
            }} />
          {tab === 'register' && emailValid && emailValid === true && <div style={{ position: 'absolute', right: 12, top: 14, color: 'var(--muted)' }}>✓</div>}
        </div>

        <div style={{ position: 'relative' }}>
          <input className="input-field" placeholder="Senha" type={showPassword ? 'text' : 'password'} value={form.password}
            onChange={e => {
              const v = e.target.value;
              set('password', v);
              if (tab === 'register') setPwdStrength(passwordStrength(v));
            }}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
          <button type="button" onClick={() => setShowPassword(s => !s)} style={{ position: 'absolute', right: 10, top: 10, background: 'transparent', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
            {showPassword ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
        {tab === 'register' && pwdStrength && <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: -6 }}>{pwdStrength}</div>}
        {tab === 'register' && (
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: -4, lineHeight: 1.5 }}>{PASSWORD_HINTS}</div>
        )}
        {tab === 'register' && (
          <input className="input-field" placeholder="Confirmar senha" type={showPassword ? 'text' : 'password'} value={form.confirmPassword}
            onChange={e => set('confirmPassword', e.target.value)} />
        )}
        {tab === 'register' && (
          <input className="input-field" placeholder="Celular" type="tel" value={form.phone}
            onChange={e => set('phone', e.target.value)} />
        )}
        {tab === 'register' && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['masculino', 'feminino', 'indefinido'].map(g => (
              <button key={g} type="button" onClick={() => set('gender', g)}
                style={{ flex: '1 1 calc(33% - 8px)', background: form.gender === g ? 'var(--gold)' : 'var(--dark3)', border: `1px solid ${form.gender === g ? 'var(--gold)' : 'var(--border)'}`, borderRadius: 10, padding: '12px', cursor: 'pointer', color: form.gender === g ? 'var(--dark)' : 'var(--text)', fontWeight: 600, fontFamily: 'DM Sans, sans-serif', fontSize: 14 }}>
                {g === 'masculino' ? '👨 Masculino' : g === 'feminino' ? '👩 Feminino' : '⚪ Indefinido'}
              </button>
            ))}
          </div>
        )}
        {tab === 'register' && (
          <>
            <div style={{ position: 'relative' }}>
              <input className="input-field" placeholder="CEP" maxLength={9} value={form.zipCode}
                onChange={e => { set('zipCode', e.target.value); if (e.target.value.replace(/\D/g, '').length === 8) buscarCep(e.target.value); }} />
              {cepLoading && <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--muted)' }}>Buscando...</div>}
            </div>
            <input className="input-field" placeholder="Endereço" value={form.address}
              onChange={e => set('address', e.target.value)} />
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="input-field" placeholder="Cidade" value={form.city}
                onChange={e => set('city', e.target.value)} style={{ flex: 1 }} />
              <input className="input-field" placeholder="Estado" value={form.state} maxLength={2}
                onChange={e => set('state', e.target.value.toUpperCase())} style={{ flex: '0 0 100px' }} />
            </div>
          </>
        )}

        {error && <div className="error-msg">{error}</div>}

        <button className="btn-primary" style={{ marginTop: 8 }} onClick={handleSubmit} disabled={loading}>
          {loading ? 'AGUARDE...' : tab === 'login' ? 'ENTRAR' : 'CRIAR CONTA'}
        </button>

        {tab === 'register' && (
          <button className="btn-secondary" style={{ marginTop: 8 }} onClick={() => setUseNewSignup(true)}>
            Cadastro com CNPJ (Empresas)
          </button>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, color: 'var(--muted)', fontSize: 13, flexWrap: 'wrap', gap: 10 }}>
        <span>Ao continuar, você concorda com os Termos de Uso da Lebux</span>
        {tab === 'login' && (
          <button type="button" className="btn-link" style={{ background: 'transparent', border: 'none', color: 'var(--gold)', cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => navigate('forgot-password')}>
            Esqueci minha senha
          </button>
        )}
      </div>
    </div>
  );
}
