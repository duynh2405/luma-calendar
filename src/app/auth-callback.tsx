import { Redirect } from 'expo-router';

/** Deep link target of the Google sign-in return (lumacalendar://auth-callback). The code is read by the sync service. */
export default function AuthCallback() {
  return <Redirect href="/settings" />;
}
