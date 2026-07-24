import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Card, CardHeader } from '@/components/ui/Card';
import { Camera, Mail, Briefcase, Calendar, Check } from 'lucide-react';

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setJobTitle(profile.job_title || '');
      setBio(profile.bio || '');
      setAvatarUrl(profile.avatar_url || '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, job_title: jobTitle, bio })
      .eq('id', user.id);
    setSaving(false);
    if (!error) {
      setSavedMsg(true);
      await refreshProfile();
      setTimeout(() => setSavedMsg(false), 2000);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${user.id}/avatar.${ext}`;
    const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (upErr) {
      // If bucket doesn't exist, fall back to a data URL
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = reader.result as string;
        setAvatarUrl(dataUrl);
        await supabase.from('profiles').update({ avatar_url: dataUrl }).eq('id', user.id);
        await refreshProfile();
        setUploading(false);
      };
      reader.readAsDataURL(file);
      return;
    }
    const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
    setAvatarUrl(pub.publicUrl);
    await supabase.from('profiles').update({ avatar_url: pub.publicUrl }).eq('id', user.id);
    await refreshProfile();
    setUploading(false);
  };

  const initials = (fullName || 'U').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Profile header card */}
      <Card className="overflow-hidden">
        <div className="h-28 bg-gradient-to-br from-brand-500 to-accent-500" />
        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col items-start gap-4 sm:flex-row sm:items-end">
            <div className="relative">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-gradient-to-br from-brand-500 to-accent-500 text-2xl font-bold text-white shadow-lg dark:border-slate-800">
                {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : initials}
              </div>
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-brand-600 text-white shadow-md transition-transform hover:scale-110 dark:border-slate-800"
                title="Upload photo"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
            </div>
            <div className="flex-1 pb-1">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{fullName || 'Your Name'}</h2>
              <p className="text-sm text-gray-500 dark:text-slate-400">{jobTitle || 'Add your job title'}</p>
            </div>
            {uploading && <span className="text-sm text-brand-500">Uploading...</span>}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Edit form */}
        <Card className="lg:col-span-2">
          <CardHeader title="Edit Profile" subtitle="Update your personal information" />
          <form onSubmit={handleSave} className="space-y-4 p-5">
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Doe" />
            <Input label="Job Title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Product Manager" />
            <Textarea label="Bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell us about yourself..." />
            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
              {savedMsg && <span className="flex items-center gap-1 text-sm text-success-500"><Check className="h-4 w-4" />Saved!</span>}
            </div>
          </form>
        </Card>

        {/* Account info */}
        <Card>
          <CardHeader title="Account Details" />
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500"><Mail className="h-5 w-5" /></div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500 dark:text-slate-400">Email</p>
                <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{user?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10 text-accent-500"><Briefcase className="h-5 w-5" /></div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Role</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{jobTitle || 'Not set'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-500/10 text-success-500"><Calendar className="h-5 w-5" /></div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Member since</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{profile ? new Date(profile.created_at).toLocaleDateString() : ''}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
