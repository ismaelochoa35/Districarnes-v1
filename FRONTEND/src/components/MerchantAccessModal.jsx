import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { requestJson } from '../lib/api.js';
import { getCurrentCoordinates } from '../lib/geolocation.js';
import { clearSessionDraft, readSessionDraft, writeSessionDraft } from '../lib/sessionDrafts.js';
import Toast, { useToast } from './Toast.jsx';

const EMPTY_REGISTRATION = {
  store_name: '',
  name: '',
  password: '',
  confirmation: '',
  address: '',
  locality: '',
  city: 'Bogotá',
  department: 'Bogotá D.C.',
  latitude: null,
  longitude: null
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LEGAL_DOCUMENTS = {
  terms: {
    title: 'Términos y condiciones',
    sections: [
      {
        title: '1. Uso de Districarnes',
        text: 'Districarnes permite consultar carnicerías y sus catálogos, y facilita que los clientes se comuniquen con cada negocio. Al crear una cuenta, aceptas usar el servicio de forma legal y mantener tus datos actualizados.'
      },
      {
        title: '2. Cuentas de carnicería',
        text: 'La persona que registra una tienda declara estar autorizada para administrarla. Es responsable de cuidar sus credenciales y de las acciones realizadas desde su cuenta. Debe informar datos de contacto y ubicación correctos.'
      },
      {
        title: '3. Catálogos y pedidos',
        text: 'Cada carnicería es responsable de sus productos, precios, disponibilidad, preparación y atención. Un pedido enviado desde la plataforma es una solicitud y solo queda confirmado cuando la tienda lo acepta. Las condiciones de pago, entrega o recogida se coordinan con el negocio.'
      },
      {
        title: '4. Uso permitido',
        text: 'No se permite publicar información engañosa, infringir derechos de otras personas, intentar acceder a cuentas ajenas ni interferir con el funcionamiento de la plataforma. La tienda debe cumplir las normas aplicables a su actividad y a la venta de alimentos.'
      },
      {
        title: '5. Disponibilidad y cambios',
        text: 'Trabajamos para mantener el servicio disponible, pero algunas funciones pueden interrumpirse por mantenimiento o causas ajenas. Podemos actualizar estas condiciones; los cambios se mostrarán en esta sección.'
      }
    ]
  },
  privacy: {
    title: 'Política de privacidad',
    sections: [
      {
        title: '1. Datos que recopilamos',
        text: 'Para crear y administrar una cuenta podemos solicitar nombre del propietario, correo electrónico, nombre de la carnicería, dirección, localidad, ciudad, departamento y contraseña. También procesamos códigos de verificación y datos necesarios para organizar pedidos y proteger la cuenta.'
      },
      {
        title: '2. Para qué usamos los datos',
        text: 'Usamos la información para crear y verificar cuentas, iniciar sesión, mostrar carnicerías y catálogos, gestionar pedidos, recuperar el acceso, brindar soporte y prevenir usos indebidos.'
      },
      {
        title: '3. Ubicación',
        text: 'La ubicación precisa solo se consulta si eliges “Usar mi ubicación actual” y con el permiso del navegador. Las coordenadas se envían a OpenStreetMap para obtener una dirección aproximada y se guardan para ubicar la tienda en el directorio. Puedes escribir o corregir la dirección manualmente.'
      },
      {
        title: '4. Visibilidad y proveedores',
        text: 'El nombre, catálogo, dirección y ubicación que registres para la tienda pueden ser visibles públicamente en el directorio. Compartimos con proveedores únicamente lo necesario para operar funciones como el envío de correos de verificación o recuperación. No vendemos datos personales.'
      },
      {
        title: '5. Seguridad y derechos',
        text: 'Las contraseñas se almacenan protegidas mediante hash y aplicamos medidas razonables para resguardar la información. Puedes solicitar acceso, corrección o eliminación de tus datos mediante los canales de contacto publicados en el sitio, sujeto a las obligaciones legales aplicables.'
      }
    ]
  }
};

export default function MerchantAccessModal({ initialMode, open, onClose }) {
  const dialogRef = useRef(null);
  const navigate = useNavigate();
  const showToast = useToast();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginAutocompleteEnabled, setLoginAutocompleteEnabled] = useState(false);
  const [registration, setRegistration] = useState(EMPTY_REGISTRATION);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationFeedback, setLocationFeedback] = useState('');
  const [locationFeedbackIsError, setLocationFeedbackIsError] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [legalDocument, setLegalDocument] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirmation, setResetConfirmation] = useState('');
  const [registrationTouched, setRegistrationTouched] = useState({});
  const [registrationAttempted, setRegistrationAttempted] = useState(false);

  const dismissAccessToast = useCallback(() => {
    setError('');
    setNotice('');
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const savedDraft = readSessionDraft('merchant-access-form', {});
      dialog.showModal();
      setMode(savedDraft.mode || initialMode);
      setEmail(savedDraft.email || '');
      setPassword('');
      setCode('');
      setRegistration({
        ...EMPTY_REGISTRATION,
        ...savedDraft.registration,
        password: '',
        confirmation: ''
      });
      setLoginAutocompleteEnabled(false);
      setError('');
      setNotice('');
      setLocationFeedback('');
      setLocationFeedbackIsError(false);
      setAcceptedTerms(false);
      setLegalDocument(null);
      setRegistrationTouched({});
      setRegistrationAttempted(false);
    }
    if (!open && dialog.open) dialog.close();
  }, [initialMode, open]);

  useEffect(() => {
    if (!open) return;
    writeSessionDraft('merchant-access-form', {
      mode,
      email,
      registration: {
        store_name: registration.store_name,
        name: registration.name,
        address: registration.address,
        locality: registration.locality,
        city: registration.city,
        department: registration.department,
        latitude: registration.latitude,
        longitude: registration.longitude
      }
    });
  }, [email, mode, open, registration]);

  function closeModal() {
    setEmail('');
    setPassword('');
    setCode('');
    setLoginAutocompleteEnabled(false);
    setError('');
    setNotice('');
    clearSessionDraft('merchant-access-form');
    onClose();
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setLoginAutocompleteEnabled(false);
    setError('');
    setNotice('');
    setLocationFeedback('');
    setLocationFeedbackIsError(false);
    if (nextMode === 'register') {
      setEmail('');
      setAcceptedTerms(false);
      setRegistrationTouched({});
      setRegistrationAttempted(false);
    }
  }

  function isRegistrationComplete() {
    const requiredFields = [
      'store_name',
      'name',
      'address',
      'locality',
      'city',
      'department'
    ];
    return requiredFields.every(field => registration[field].trim())
      && registration.password.length >= 12
      && registration.password === registration.confirmation
      && registration.latitude !== null
      && registration.longitude !== null
      && acceptedTerms;
  }

  function getRegistrationFieldError(field) {
    const value = registration[field];
    const showRequiredError = registrationAttempted || registrationTouched[field];

    if (field === 'password') {
      if (!value && showRequiredError) return 'Ingresa una contraseña.';
      if (value && value.length < 12) return 'La contraseña debe tener al menos 12 caracteres.';
      return '';
    }

    if (field === 'confirmation') {
      if (!value && showRequiredError) return 'Confirma tu contraseña.';
      if (value && value !== registration.password) return 'Las contraseñas no coinciden.';
      return '';
    }

    return !value.trim() && showRequiredError ? 'Completa este campo.' : '';
  }

  function touchRegistrationField(field) {
    setRegistrationTouched(current => ({ ...current, [field]: true }));
  }

  function openLegalDocument(document) {
    setLegalDocument(document);
    setError('');
    setNotice('');
  }

  async function submitLogin(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Escribe un correo electrónico válido.');
      return;
    }
    if (!password) {
      setError('Escribe tu contraseña.');
      return;
    }
    setSubmitting(true);

    try {
      const identity = await requestJson('/api/v1/merchant/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      closeModal();
      showToast('Sesión iniciada correctamente.');
      navigate(
        identity.must_change_password ? '/carnicero/cambiar-clave' : '/carnicero',
        { replace: true }
      );
    } catch (requestError) {
      setError(requestError.message || 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  }

  function startRegistration(event) {
    event.preventDefault();
    setRegistrationAttempted(true);
    setError('');
    setNotice('');
    if (!isRegistrationComplete()) {
      if (registration.password.length < 12) {
        setError('La contraseña debe tener al menos 12 caracteres.');
      } else if (registration.password !== registration.confirmation) {
        setError('Las contraseñas no coinciden.');
      } else if (!acceptedTerms) {
        setError('Debes aceptar los términos y la política de privacidad.');
      } else if (registration.latitude === null || registration.longitude === null) {
        setLocationFeedback('Usa tu ubicación actual para guardar las coordenadas del local.');
        setLocationFeedbackIsError(true);
        setError('Registra la ubicación de la carnicería para continuar.');
      } else {
        setError('Completa todos los campos obligatorios.');
      }
      return;
    }
    setEmail('');
    setMode('email');
  }

  async function submitRegistration(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    const registrationEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(registrationEmail)) {
      setError('Escribe un correo electrónico válido.');
      return;
    }
    setSubmitting(true);
    try {
      await requestJson('/api/v1/merchant/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_name: registration.store_name,
          name: registration.name,
          email: registrationEmail,
          password: registration.password,
          address: registration.address,
          locality: registration.locality,
          city: registration.city,
          department: registration.department,
          latitude: registration.latitude,
          longitude: registration.longitude
        })
      });
      setEmail(registrationEmail);
      setCode('');
      setNotice('Te enviamos un código de seis dígitos a tu correo.');
      setMode('verify');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo crear la solicitud.');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitPasswordResetRequest(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    const resetEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(resetEmail)) {
      setError('Escribe un correo electrónico válido.');
      return;
    }
    setSubmitting(true);

    try {
      const result = await requestJson('/api/v1/merchant/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail })
      });
      setEmail(resetEmail);
      setCode('');
      setResetPassword('');
      setResetConfirmation('');
      setNotice(
        result.message
        || 'Si el correo está asociado a una cuenta, recibirás un código para restablecer la contraseña.'
      );
      setMode('reset');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo enviar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitPasswordReset(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!/^\d{6}$/.test(code)) {
      setError('Ingresa el código de seis dígitos.');
      return;
    }
    if (resetPassword.length < 12) {
      setError('La contraseña debe tener al menos 12 caracteres.');
      return;
    }
    if (resetPassword !== resetConfirmation) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await requestJson('/api/v1/merchant/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          code,
          new_password: resetPassword
        })
      });
      setCode('');
      setPassword('');
      setResetPassword('');
      setResetConfirmation('');
      setNotice(result.message || 'Contraseña actualizada exitosamente. Ahora puedes iniciar sesión.');
      setMode('login');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo restablecer la contraseña.');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitVerification(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!/^\d{6}$/.test(code)) {
      setError('Ingresa el código de seis dígitos.');
      return;
    }
    setSubmitting(true);
    try {
      await requestJson('/api/v1/merchant/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      });
      setPassword('');
      setRegistration(EMPTY_REGISTRATION);
      setNotice('Cuenta creada exitosamente. Ya puedes iniciar sesión.');
      setMode('login');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo verificar el código.');
    } finally {
      setSubmitting(false);
    }
  }

  async function resendCode() {
    setResending(true);
    setError('');
    setNotice('');
    try {
      const result = await requestJson('/api/v1/merchant/auth/resend-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      setNotice(result.message || 'Te enviamos un nuevo código.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo reenviar el código.');
    } finally {
      setResending(false);
    }
  }

  function updateRegistration(field, value) {
    touchRegistrationField(field);
    setRegistration(current => ({ ...current, [field]: value }));
  }

  async function useCurrentLocation() {
    setLocating(true);
    setError('');
    setNotice('');
    setLocationFeedback('');
    setLocationFeedbackIsError(false);

    try {
      const coordinates = await getCurrentCoordinates();
      const latitude = Number(coordinates.latitude.toFixed(6));
      const longitude = Number(coordinates.longitude.toFixed(6));
      setRegistration(current => ({
        ...current,
        latitude,
        longitude
      }));
      const query = new URLSearchParams({
        format: 'jsonv2',
        addressdetails: '1',
        zoom: '18',
        lat: coordinates.latitude.toString(),
        lon: coordinates.longitude.toString()
      });
      let place;
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?${query}`,
          { headers: { 'Accept-Language': 'es' } }
        );
        if (!response.ok) throw new Error('Reverse geocoding unavailable');
        place = await response.json();
        if (!place.address) throw new Error('Reverse geocoding returned no address');
      } catch {
        setLocationFeedback(
          'Ubicación guardada, pero no pudimos detectar la dirección. Completa o revisa los campos.'
        );
        return;
      }

      const addressParts = place.address;
      const street = addressParts.road
        || addressParts.pedestrian
        || addressParts.residential
        || addressParts.footway
        || place.name
        || '';
      const address = [street, addressParts.house_number ? `# ${addressParts.house_number}` : '']
        .filter(Boolean)
        .join(' ');
      const locality = addressParts.suburb
        || addressParts.neighbourhood
        || addressParts.quarter
        || addressParts.city_district
        || addressParts.borough
        || '';
      const city = addressParts.city
        || addressParts.town
        || addressParts.village
        || addressParts.municipality
        || '';
      const department = addressParts.state || addressParts.region || '';

      setRegistration(current => ({
        ...current,
        address: address || current.address,
        locality: locality || current.locality,
        city: city || current.city,
        department: department || current.department,
        latitude,
        longitude
      }));
      setLocationFeedback(
        address && locality
          ? 'Ubicación lista. Revisa los datos.'
          : 'Ubicación parcial. Revisa y completa los campos.'
      );
    } catch (locationError) {
      setLocationFeedback(
        locationError instanceof TypeError
          ? 'No pudimos consultar OpenStreetMap. Completa la ubicación manualmente.'
          : locationError.message || 'No pudimos completar la ubicación.'
      );
      setLocationFeedbackIsError(true);
    } finally {
      setLocating(false);
    }
  }

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) closeModal();
  }

  return (
    <dialog
      aria-labelledby="merchant-access-title"
      className="merchant-access-dialog"
      onCancel={event => {
        event.preventDefault();
        closeModal();
      }}
      onClick={handleBackdropClick}
      onClose={() => {
        if (open) onClose();
      }}
      ref={dialogRef}
    >
      <div className="merchant-access-modal-content">
        <button
          aria-label="Cerrar ventana"
          className="merchant-modal-close"
          onClick={closeModal}
          type="button"
        >
          ×
        </button>
        <p className="eyebrow">PORTAL DE CARNICERÍA</p>
        <h2 id="merchant-access-title">
          {legalDocument
            ? LEGAL_DOCUMENTS[legalDocument].title
            : mode === 'login'
              ? 'Ingresa a tu tienda'
              : mode === 'register'
                ? 'Crea la cuenta de tu carnicería'
                : mode === 'email'
                  ? 'Confirma tu correo electrónico'
                  : mode === 'forgot'
                    ? 'Recupera tu contraseña'
                    : mode === 'reset'
                      ? 'Restablece tu contraseña'
                      : 'Ingresa el código de verificación'}
        </h2>
        <p className="merchant-modal-intro">
          {legalDocument
            ? 'Lee este documento antes de volver al formulario de creación de cuenta.'
            : mode === 'login'
              ? 'Administra tu catálogo y organiza los pedidos.'
              : mode === 'register'
                ? 'Completa los datos de tu carnicería para comenzar.'
                : mode === 'email'
                  ? 'Para crear tu cuenta, te enviaremos un código de verificación de seis dígitos. Escribe el correo donde quieres recibirlo.'
                  : mode === 'forgot'
                    ? 'Escribe el correo asociado a tu cuenta. Si existe, enviaremos un código de recuperación.'
                    : mode === 'reset'
                      ? `Si ${email} está asociado a una cuenta, recibirás un código. Ingresa el código y crea una contraseña nueva.`
                      : `Escribe el código de seis dígitos que enviamos a ${email}.`}
        </p>

        <Toast
          message={error || notice}
          onDismiss={dismissAccessToast}
          type={error ? 'error' : 'success'}
        />

        {legalDocument ? (
          <section aria-label={LEGAL_DOCUMENTS[legalDocument].title} className="merchant-legal-document">
            <div className="merchant-legal-document-copy">
              {LEGAL_DOCUMENTS[legalDocument].sections.map(section => (
                <section key={section.title}>
                  <h3>{section.title}</h3>
                  <p>{section.text}</p>
                </section>
              ))}
              <p className="merchant-legal-disclaimer">
                Texto base para el proyecto académico. Antes de publicar el servicio, debe completarse con los datos del responsable y revisarse jurídicamente.
              </p>
            </div>
            <button
              className="button button-primary"
              onClick={() => setLegalDocument(null)}
              type="button"
            >
              Volver al registro
            </button>
          </section>
        ) : mode === 'login' ? (
          <form
            autoComplete={loginAutocompleteEnabled ? 'on' : 'off'}
            className="merchant-form"
            noValidate
            onSubmit={submitLogin}
          >
            <label>
              Correo
              <input
                autoComplete={loginAutocompleteEnabled ? 'username' : 'off'}
                maxLength={100}
                onChange={event => setEmail(event.target.value)}
                onFocus={() => setLoginAutocompleteEnabled(true)}
                onPointerDown={() => setLoginAutocompleteEnabled(true)}
                required
                type="email"
                value={email}
              />
            </label>
            <label>
              Contraseña
              <input
                autoComplete={loginAutocompleteEnabled ? 'current-password' : 'off'}
                onChange={event => setPassword(event.target.value)}
                onFocus={() => setLoginAutocompleteEnabled(true)}
                onPointerDown={() => setLoginAutocompleteEnabled(true)}
                required
                type="password"
                value={password}
              />
            </label>
            <button className="button button-primary" disabled={submitting} type="submit">
              {submitting ? 'Ingresando…' : 'Ingresar'}
            </button>
            <p className="merchant-modal-switch">
              <button onClick={() => changeMode('forgot')} type="button">
                ¿Olvidaste tu contraseña?
              </button>
            </p>
            <p className="merchant-modal-switch">
              ¿Tu carnicería aún no tiene cuenta?{' '}
              <button onClick={() => changeMode('register')} type="button">Crear cuenta</button>
            </p>
          </form>
        ) : mode === 'register' ? (
          <form className="merchant-form merchant-registration-form" noValidate onSubmit={startRegistration}>
            <label>
              Nombre de la carnicería
              <input
                autoFocus
                maxLength={120}
                onChange={event => updateRegistration('store_name', event.target.value)}
                onBlur={() => touchRegistrationField('store_name')}
                required
                value={registration.store_name}
              />
              {getRegistrationFieldError('store_name') ? (
                <span className="merchant-field-error">{getRegistrationFieldError('store_name')}</span>
              ) : null}
            </label>
            <label>
              Tu nombre completo
              <input
                autoComplete="name"
                maxLength={100}
                onChange={event => updateRegistration('name', event.target.value)}
                onBlur={() => touchRegistrationField('name')}
                required
                value={registration.name}
              />
              {getRegistrationFieldError('name') ? (
                <span className="merchant-field-error">{getRegistrationFieldError('name')}</span>
              ) : null}
            </label>
            <button
              className="merchant-location-button"
              disabled={locating}
              onClick={useCurrentLocation}
              type="button"
            >
              {locating ? 'Buscando ubicación…' : 'Usar mi ubicación actual'}
            </button>
            <p
              aria-live="polite"
              className={`merchant-location-note${locationFeedbackIsError ? ' merchant-location-note-error' : ''}`}
              role={locationFeedback ? (locationFeedbackIsError ? 'alert' : 'status') : undefined}
            >
              {locationFeedback || (
                <>
                  La ubicación del local es necesaria para mostrar tu carnicería en el mapa. Tus coordenadas se enviarán a{' '}
                  <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">
                    OpenStreetMap
                  </a>{' '}
                  al detectar la dirección.
                </>
              )}
            </p>
            <label>
              Dirección
              <input
                autoComplete="street-address"
                maxLength={200}
                onChange={event => updateRegistration('address', event.target.value)}
                onBlur={() => touchRegistrationField('address')}
                required
                value={registration.address}
              />
              {getRegistrationFieldError('address') ? (
                <span className="merchant-field-error">{getRegistrationFieldError('address')}</span>
              ) : null}
            </label>
            <label>
              Localidad
              <input
                maxLength={100}
                onChange={event => updateRegistration('locality', event.target.value)}
                onBlur={() => touchRegistrationField('locality')}
                placeholder="Ej. Suba"
                required
                value={registration.locality}
              />
              {getRegistrationFieldError('locality') ? (
                <span className="merchant-field-error">{getRegistrationFieldError('locality')}</span>
              ) : null}
            </label>
            <label>
              Ciudad
              <input
                autoComplete="address-level2"
                maxLength={100}
                onChange={event => updateRegistration('city', event.target.value)}
                onBlur={() => touchRegistrationField('city')}
                required
                value={registration.city}
              />
              {getRegistrationFieldError('city') ? (
                <span className="merchant-field-error">{getRegistrationFieldError('city')}</span>
              ) : null}
            </label>
            <label>
              Departamento
              <input
                autoComplete="address-level1"
                maxLength={100}
                onChange={event => updateRegistration('department', event.target.value)}
                onBlur={() => touchRegistrationField('department')}
                required
                value={registration.department}
              />
              {getRegistrationFieldError('department') ? (
                <span className="merchant-field-error">{getRegistrationFieldError('department')}</span>
              ) : null}
            </label>
            <label>
              Contraseña (12+ caracteres)
              <input
                autoComplete="new-password"
                onChange={event => updateRegistration('password', event.target.value)}
                onBlur={() => touchRegistrationField('password')}
                required
                type="password"
                value={registration.password}
              />
              {getRegistrationFieldError('password') ? (
                <span className="merchant-field-error">{getRegistrationFieldError('password')}</span>
              ) : null}
            </label>
            <label>
              Confirma la contraseña
              <input
                autoComplete="new-password"
                onChange={event => updateRegistration('confirmation', event.target.value)}
                onBlur={() => touchRegistrationField('confirmation')}
                required
                type="password"
                value={registration.confirmation}
              />
              {getRegistrationFieldError('confirmation') ? (
                <span className="merchant-field-error">{getRegistrationFieldError('confirmation')}</span>
              ) : null}
            </label>
            <div className="merchant-legal-consent">
              <label>
                <input
                  checked={acceptedTerms}
                  onChange={event => setAcceptedTerms(event.target.checked)}
                  required
                  type="checkbox"
                />
                <span>He leído y acepto los términos y la política de privacidad.</span>
              </label>
              <div>
                <button onClick={() => openLegalDocument('terms')} type="button">
                  Términos y condiciones
                </button>
                <button onClick={() => openLegalDocument('privacy')} type="button">
                  Política de privacidad
                </button>
              </div>
              {!acceptedTerms ? (
                <span className="merchant-field-error">Debes aceptar los documentos para continuar.</span>
              ) : null}
            </div>
            {!isRegistrationComplete() ? (
              <p className="merchant-form-validation-summary">
                Completa los campos obligatorios, registra la ubicación del local y acepta los documentos para continuar.
              </p>
            ) : null}
            <button
              className="button button-primary"
              disabled={locating || !isRegistrationComplete()}
              type="submit"
            >
              Crear cuenta
            </button>
            <p className="merchant-modal-switch">
              ¿Ya tienes cuenta?{' '}
              <button onClick={() => changeMode('login')} type="button">Ingresar</button>
            </p>
          </form>
        ) : mode === 'email' ? (
          <form className="merchant-form merchant-email-form" noValidate onSubmit={submitRegistration}>
            <label>
              Correo donde recibirás el código
              <input
                autoComplete="email"
                autoFocus
                maxLength={100}
                onChange={event => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
              {email && !EMAIL_PATTERN.test(email.trim()) ? (
                <span className="merchant-field-error">Escribe un correo electrónico válido.</span>
              ) : null}
            </label>
            {EMAIL_PATTERN.test(email.trim()) ? (
              <button className="button button-primary" disabled={submitting} type="submit">
                {submitting ? 'Enviando código…' : 'Enviar código de verificación'}
              </button>
            ) : null}
            <p className="merchant-modal-switch">
              ¿Necesitas corregir los datos?{' '}
              <button onClick={() => changeMode('register')} type="button">Volver</button>
            </p>
          </form>
        ) : mode === 'forgot' ? (
          <form className="merchant-form" noValidate onSubmit={submitPasswordResetRequest}>
            <label>
              Correo asociado a tu cuenta
              <input
                autoComplete="email"
                autoFocus
                maxLength={100}
                onChange={event => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
              {email && !EMAIL_PATTERN.test(email.trim()) ? (
                <span className="merchant-field-error">Escribe un correo electrónico válido.</span>
              ) : null}
            </label>
            {EMAIL_PATTERN.test(email.trim()) ? (
              <button className="button button-primary" disabled={submitting} type="submit">
                {submitting ? 'Enviando…' : 'Enviar código de recuperación'}
              </button>
            ) : null}
            <p className="merchant-modal-switch">
              <button onClick={() => changeMode('login')} type="button">
                Volver a ingresar
              </button>
            </p>
          </form>
        ) : mode === 'reset' ? (
          <form className="merchant-form" noValidate onSubmit={submitPasswordReset}>
            <label>
              Código de recuperación
              <input
                autoComplete="one-time-code"
                autoFocus
                inputMode="numeric"
                maxLength={6}
                onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                pattern="[0-9]{6}"
                placeholder="000000"
                required
                value={code}
              />
              {code && code.length !== 6 ? (
                <span className="merchant-field-error">El código debe tener seis dígitos.</span>
              ) : null}
            </label>
            <label>
              Nueva contraseña (mínimo 12 caracteres)
              <input
                autoComplete="new-password"
                onChange={event => setResetPassword(event.target.value)}
                required
                type="password"
                value={resetPassword}
              />
              {resetPassword && resetPassword.length < 12 ? (
                <span className="merchant-field-error">La contraseña debe tener al menos 12 caracteres.</span>
              ) : null}
            </label>
            <label>
              Confirma la nueva contraseña
              <input
                autoComplete="new-password"
                onChange={event => setResetConfirmation(event.target.value)}
                required
                type="password"
                value={resetConfirmation}
              />
              {resetConfirmation && resetPassword !== resetConfirmation ? (
                <span className="merchant-field-error">Las contraseñas no coinciden.</span>
              ) : null}
            </label>
            <button className="button button-primary" disabled={submitting} type="submit">
              {submitting ? 'Actualizando…' : 'Restablecer contraseña'}
            </button>
            <p className="merchant-modal-switch">
              ¿No recibiste el código?{' '}
              <button onClick={() => changeMode('forgot')} type="button">Volver a solicitar</button>
            </p>
          </form>
        ) : (
          <form className="merchant-form" noValidate onSubmit={submitVerification}>
            <label>
              Código de verificación
              <input
                autoComplete="one-time-code"
                autoFocus
                inputMode="numeric"
                maxLength={6}
                onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                pattern="[0-9]{6}"
                placeholder="000000"
                required
                value={code}
              />
              {code && code.length !== 6 ? (
                <span className="merchant-field-error">El código debe tener seis dígitos.</span>
              ) : null}
            </label>
            <p className="merchant-login-help">El código vence en 10 minutos.</p>
            {import.meta.env.DEV ? (
              <a className="merchant-modal-mailbox" href="http://localhost:8025" rel="noreferrer" target="_blank">
                Abrir bandeja de correo de prueba
              </a>
            ) : null}
            <button className="button button-primary" disabled={submitting} type="submit">
              {submitting ? 'Verificando…' : 'Verificar y activar tienda'}
            </button>
            <button
              className="merchant-modal-resend"
              disabled={resending}
              onClick={resendCode}
              type="button"
            >
              {resending ? 'Reenviando…' : 'Reenviar código'}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
