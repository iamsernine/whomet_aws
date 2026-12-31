'use client';

import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import ChatApp from './ChatApp';
import { amplifyConfigured } from '@/lib/amplify-outputs';

export default function AuthGate() {
  if (!amplifyConfigured()) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
        <img src="/logo.png" alt="" className="mb-6 h-16 w-16" />
        <h1 className="text-2xl font-semibold tracking-tight">Whomet</h1>
        <p className="mt-3 text-sm leading-6 text-neutral-700">
          The Amplify backend is not connected yet. Configure AWS credentials, then run{' '}
          <code className="rounded bg-neutral-100 px-1">npx ampx sandbox --once</code> to generate a real{' '}
          <code className="rounded bg-neutral-100 px-1">amplify_outputs.json</code>.
        </p>
      </main>
    );
  }

  return (
    <Authenticator
      loginMechanisms={['email']}
      hideSignUp={false}
      variation="modal"
      components={{
        Header() {
          return (
            <div className="flex flex-col items-center gap-3 px-6 pt-8">
              <img src="/logo.png" alt="Whomet" className="h-14 w-14" />
              <p className="text-lg font-semibold tracking-tight">Whomet</p>
              <p className="text-center text-sm text-neutral-600">Who did I meet?</p>
            </div>
          );
        },
      }}
    >
      {({ signOut, user }) => <ChatApp email={user?.signInDetails?.loginId ?? ''} onSignOut={signOut} />}
    </Authenticator>
  );
}
