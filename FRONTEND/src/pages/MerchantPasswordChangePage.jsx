import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { useToast } from '../components/Toast.jsx';
import { requestJson } from '../lib/api.js';

export default function MerchantPasswordChangePage() {
  const navigate = useNavigate();
  const showToast = useToast();
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    requestJson('/api/v1/merchant/auth/me')
      .then(identity => {
        if (!active) return;
        if (!identity.must_change_password) {
          navigate('/carnicero', { replace: true });
        }
      })
      .catch(requestError => {
        if (!active) return;
        if (requestError.status === 401) {
          navigate('/?acceso=login', { replace: true });
        } else {
          showToast(requestError.message || 'No se pudo validar la sesión.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate, showToast]);

  async function submitChange(event) {
    event.preventDefault();
    if (newPassword !== confirmation) {
      showToast('Las contraseñas nuevas no coinciden.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await requestJson('/api/v1/merchant/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword
        })
      });
      showToast('Contraseña actualizada exitosamente.');
      navigate('/carnicero', { replace: true });
    } catch (requestError) {
      showToast(requestError.message || 'No se pudo cambiar la contraseña.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-shell">
      <SiteHeader actionLabel="Volver a explorar" actionTo="/explorar" />
      <main className="merchant-login-wrap">
        <section aria-labelledby="merchant-password-title" className="merchant-login-card">
          <p className="eyebrow">PROTEGE TU CUENTA</p>
          <h1 id="merchant-password-title">Crea tu contraseña personal</h1>
          <p>
            Por seguridad, cambia la contraseña temporal antes de administrar tu carnicería.
            Usa al menos 12 caracteres.
          </p>
          {loading ? (
            <p role="status">Validando tu sesión…</p>
          ) : (
            <form className="merchant-form" onSubmit={submitChange}>
              <label>
                Contraseña temporal actual
                <input
                  autoComplete="current-password"
                  onChange={event => setCurrentPassword(event.target.value)}
                  required
                  type="password"
                  value={currentPassword}
                />
              </label>
              <label>
                Nueva contraseña
                <input
                  autoComplete="new-password"
                  minLength={12}
                  onChange={event => setNewPassword(event.target.value)}
                  required
                  type="password"
                  value={newPassword}
                />
              </label>
              <label>
                Confirma la nueva contraseña
                <input
                  autoComplete="new-password"
                  minLength={12}
                  onChange={event => setConfirmation(event.target.value)}
                  required
                  type="password"
                  value={confirmation}
                />
              </label>
              <button
                className="button button-primary"
                disabled={submitting || loading}
                type="submit"
              >
                {submitting ? 'Guardando…' : 'Guardar contraseña'}
              </button>
            </form>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
