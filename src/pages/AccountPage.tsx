import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { navigate } from '@/lib/router';

export function AccountPage() {
  const { profile, session, updateProfile, signOut } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState(profile?.name ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [saving, setSaving] = useState(false);

  if (!session || !profile) {
    navigate('/login?redirect=/account');
    return null;
  }

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, address });
      toast('Profile updated');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 font-display text-3xl font-bold text-white">My Account</h1>

      <form onSubmit={onSave} className="card space-y-5 p-6">
        <div>
          <label htmlFor="acct-email" className="label">Email</label>
          <input id="acct-email" value={profile.email} disabled className="input opacity-60" />
        </div>
        <div>
          <label htmlFor="acct-name" className="label">Full name</label>
          <input
            id="acct-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="acct-address" className="label">Default shipping address</label>
          <textarea
            id="acct-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="input min-h-24 resize-y"
            placeholder="Street, city, postal code, country"
          />
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <span className="rounded-full bg-night-700 px-2.5 py-1 text-xs font-semibold capitalize text-mist-300">
            Role: {profile.role}
          </span>
        </div>
      </form>

      <button
        onClick={async () => {
          await signOut();
          navigate('/');
        }}
        className="btn-secondary mt-6"
      >
        Sign out
      </button>
    </div>
  );
}
