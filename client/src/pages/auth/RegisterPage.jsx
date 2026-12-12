import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Card, CardBody, FormField, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { addToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    const nextErrors = {};

    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Enter your full name (at least 2 characters).';
    }
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Enter an email address in the format you@company.com.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Use at least 8 characters for your password.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        name: fullName.trim(),
        email: email.trim(),
        password,
      });
      addToast({
        variant: 'success',
        title: 'Account created',
        description: 'Welcome to TrackForge.',
      });
      navigate('/', { replace: true });
    } catch (error) {
      setFormError(extractErrorMessage(error, 'Unable to create account.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="shadow-[var(--shadow-card-hover)]">
      <CardBody className="p-7 space-y-6">
        <div className="space-y-1.5 text-center">
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink">
            Create your TrackForge account
          </h1>
          <p className="text-[13.5px] text-ink-secondary">
            Start organizing projects and engineering issues in minutes.
          </p>
        </div>

        {formError ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormField id="register-name" label="Full name" required error={errors.fullName}>
            <Input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              required
              placeholder="Maya Lin"
              value={fullName}
              hasError={Boolean(errors.fullName)}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                if (formError) setFormError('');
              }}
            />
          </FormField>

          <FormField id="register-email" label="Work email" required error={errors.email}>
            <Input
              id="register-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              placeholder="you@company.com"
              value={email}
              hasError={Boolean(errors.email)}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                if (formError) setFormError('');
              }}
            />
          </FormField>

          <FormField
            id="register-password"
            label="Password"
            hint="Use at least 8 characters. Password managers and pasting are supported."
            required
            error={errors.password}
          >
            <Input
              id="register-password"
              name="new-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={8}
              enterKeyHint="done"
              required
              placeholder="Create a strong password"
              value={password}
              hasError={Boolean(errors.password)}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                if (formError) setFormError('');
              }}
              rightSlot={
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="p-1 text-ink-muted hover:text-ink rounded"
                >
                  {showPassword ? (
                    <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                </button>
              }
            />
          </FormField>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            className="w-full mt-2"
          >
            Create account
          </Button>
        </form>

        <p className="text-center text-xs text-ink-secondary">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-primary hover:text-primary-hover transition-colors"
          >
            Sign in
          </Link>
        </p>
      </CardBody>
    </Card>
  );
}
