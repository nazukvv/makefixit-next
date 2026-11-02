import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { LoginForm } from './login-form';

export default async function LoginPage() {
  // Уже вошли — незачем показывать форму
  const session = await auth();
  if (session?.user) redirect('/admin');

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-semibold">Вход в админку</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">MakeFixIt · makefixit.cz</p>
        <div className="mt-6">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
