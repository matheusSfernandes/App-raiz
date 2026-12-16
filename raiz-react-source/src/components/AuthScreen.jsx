import { useRef, useState } from 'react';
import { sb } from '../lib/supabaseClient';
import { EyeIcon, EyeOffIcon, LogoMark } from './ui/Icons';
import AuthFeedback from './ui/AuthFeedback';
import { authFeedback, fieldError } from '../lib/authErrors';
import { getRemember, setRemember, forgetEmail } from '../lib/remember';

function PasswordInput({ invalidProps, value, onChange, label, autoComplete, name, autoFocus }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <label className="auth-label" htmlFor={name}>{label}</label>
      <div className="password-field">
        <input
          {...invalidProps} type={show ? 'text' : 'password'}
          name={name}
          id={name}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          value={value}
          onChange={onChange}
        />
        <button type="button" className="password-toggle" onClick={() => setShow(s => !s)} aria-label={show ? 'Esconder senha' : 'Mostrar senha'}>
          {show ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </>
  );
}

export default function AuthScreen() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
  const saved = getRemember();
  const [email, setEmail] = useState(saved.email || '');
  const [remember, setRememberOn] = useState(saved.on);
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e?.preventDefault();
    if (busy) return;
    setFeedback(null);

    if (mode === 'forgot') {
      if (!email) { setFeedback({ message: 'Digite seu e-mail.', fields: ['email'] }); return; }
      setBusy(true);
      try {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (error) { setFeedback(authFeedback(error)); return; }
        setFeedback({ success: 'Link enviado! Verifique seu e-mail para redefinir a senha.' });
      } catch (err) { setFeedback(authFeedback(err)); } finally { setBusy(false); }
      return;
    }

    if (!email || !password) { setFeedback({ message: 'Preencha e-mail e senha.', fields: [!email && 'email', !password && 'password'].filter(Boolean) }); return; }
    if (mode === 'signup' && password.length < 6) { setFeedback({ message: 'A senha precisa ter pelo menos 6 caracteres.', fields: ['password'] }); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) { setFeedback(authFeedback(error)); return; }
        if (data.session) setRemember(true, email.trim());
        if (data.user && !data.session) {
          setFeedback({ success: 'Conta criada! Verifique seu e-mail para confirmar antes de entrar.' });
        }
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) setFeedback(authFeedback(error));
        else setRemember(remember, email.trim());
      }
    } catch (err) { setFeedback(authFeedback(err)); } finally { setBusy(false); }
  }

  // B4: some o aviso antigo quando a pessoa volta a digitar
  function clearError() { setFeedback(null); }

  const titles = {
    login: 'Entre para acessar sua evolução pessoal.',
    signup: 'Crie sua conta para começar.',
    forgot: 'Digite seu e-mail para receber o link de redefinição.',
  };
  const emailField = useRef(null);
  function switchMode(next) {
    setMode(next);
    setFeedback(null);
    emailField.current?.focus();
  }

  const buttonLabels = { login: 'Entrar', signup: 'Criar conta', forgot: 'Enviar link' };
  const busyLabels = { login: 'Entrando…', signup: 'Criando conta…', forgot: 'Enviando…' };

  return (
    <div className="auth-screen" id="authScreen">
      <LogoMark size={48} />
      <div className="auth-logo">Hábito Raiz</div>
      <div className="auth-sub">{titles[mode]}</div>
      {/* Formulário de verdade: o iPhone (Chaves do iCloud) e o navegador oferecem salvar e preencher e-mail e senha */}
      <form onSubmit={handleSubmit} method="post" action="#" style={{ width: '100%' }}>
      <label className="auth-label" htmlFor="email">E-mail</label>
      <input type="email" name="email" id="email" {...fieldError(feedback, 'email')}
        onInvalid={e => {
          e.preventDefault();
          setFeedback({ message: 'E-mail inválido. Confira se digitou certo.', fields: ['email'] });
        }}
        ref={emailField} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" value={email} onChange={e => { setEmail(e.target.value); clearError(); }} />
      {mode === 'login' && saved.email && email === saved.email && (
        <div className="auth-remembered">
          <button type="button" onClick={() => { forgetEmail(); setEmail(''); emailField.current?.focus(); }}>Usar outro e-mail</button>
        </div>
      )}
      {mode !== 'forgot' && (
        <PasswordInput
          invalidProps={fieldError(feedback, 'password')}
          value={password}
          onChange={e => { setPassword(e.target.value); clearError(); }}
          label="Senha"
          name={mode === 'signup' ? 'new-password' : 'password'}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          autoFocus={mode === 'login' && !!saved.email}
        />
      )}
      {mode === 'login' && (
        <label className="flag-check auth-remember">
          <input type="checkbox" checked={remember} onChange={e => setRememberOn(e.target.checked)} />
          <span>Lembrar de mim<small>Continua conectado e guarda o e-mail neste aparelho</small></span>
        </label>
      )}
      <button className="btn" type="submit" aria-disabled={busy}>{busy ? busyLabels[mode] : buttonLabels[mode]}</button>
      </form>
      <AuthFeedback feedback={feedback} />

      {mode === 'login' && (
        <div className="auth-toggle">
          <button type="button" onClick={() => switchMode('forgot')}>Esqueci minha senha</button>
        </div>
      )}

      <div className="auth-toggle">
        {mode === 'signup' && (<>Já tem conta? <button type="button" onClick={() => switchMode('login')}>Entrar</button></>)}
        {mode === 'login' && (<>Não tem conta? <button type="button" onClick={() => switchMode('signup')}>Criar conta</button></>)}
        {mode === 'forgot' && (<>Lembrou a senha? <button type="button" onClick={() => switchMode('login')}>Voltar ao login</button></>)}
      </div>
      <div className="auth-legal">
        {mode === 'signup' ? 'Ao criar a conta, você concorda com os ' : ''}
        <a href="/termos.html" target="_blank" rel="noopener">Termos de uso</a>
        {mode === 'signup' ? ' e a ' : ' · '}
        <a href="/privacidade.html" target="_blank" rel="noopener">{mode === 'signup' ? 'Política de privacidade' : 'Privacidade'}</a>
        {mode === 'signup' ? '.' : ''}
      </div>
    </div>
  );
}
