import { useState, useEffect } from 'react';
import { sb } from '../lib/supabaseClient';
import AuthFeedback from './ui/AuthFeedback';
import { authFeedback, fieldError } from '../lib/authErrors';
import { EyeIcon, EyeOffIcon, LogoMark } from './ui/Icons';

function PasswordInput({ invalidProps, value, onChange, label, name }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <label className="auth-label" htmlFor={name}>{label}</label>
      <div className="password-field">
        <input {...invalidProps} type={show ? 'text' : 'password'} name={name} id={name} value={value} onChange={onChange} autoComplete="new-password" />
        <button type="button" className="password-toggle" onClick={() => setShow(s => !s)} aria-label={show ? 'Esconder senha' : 'Mostrar senha'}>
          {show ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </>
  );
}

export default function ResetPasswordScreen({ onDone }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [success, setSuccess] = useState(false);
  const [email, setEmail] = useState('');
  useEffect(() => { sb.auth.getUser().then(({ data }) => setEmail(data.user?.email || '')); }, []);

  async function handleSubmit(e) {
    e?.preventDefault();
    setFeedback(null);
    if (password.length < 6) { setFeedback({ message: 'A senha precisa ter pelo menos 6 caracteres.', fields: ['password'] }); return; }
    if (password !== confirm) { setFeedback({ message: 'As senhas não coincidem.', fields: ['confirm'] }); return; }
    try {
      const { error } = await sb.auth.updateUser({ password });
      if (error) { setFeedback(authFeedback(error)); return; }
      setSuccess(true);
    } catch (err) {
      setFeedback(authFeedback(err));
    }
  }

  if (success) {
    return (
      <div className="auth-screen" id="authScreen">
        <LogoMark size={48} />
        <div className="auth-logo">Hábito Raiz</div>
        <div id="reset-success" className="auth-sub" style={{ color: 'var(--accent)' }}>Senha alterada com sucesso!</div>
        <button autoFocus aria-describedby="reset-success" className="btn" onClick={onDone}>Continuar</button>
      </div>
    );
  }

  return (
    <div className="auth-screen" id="authScreen">
      <LogoMark size={48} />
        <div className="auth-logo">Hábito Raiz</div>
      <div className="auth-sub">Defina sua nova senha.</div>
      {/* O e-mail escondido diz ao gerenciador de senhas qual login atualizar */}
      <form onSubmit={handleSubmit} method="post" action="#" style={{ width: '100%' }}>
        <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
        <PasswordInput invalidProps={fieldError(feedback, 'password')} name="new-password" value={password} onChange={e => { setPassword(e.target.value); setFeedback(null); }} label="Nova senha" />
        <PasswordInput invalidProps={fieldError(feedback, 'confirm')} name="confirm-password" value={confirm} onChange={e => { setConfirm(e.target.value); setFeedback(null); }} label="Confirme a nova senha" />
        <button className="btn" type="submit">Salvar nova senha</button>
      </form>
      <AuthFeedback feedback={feedback} />
    </div>
  );
}
