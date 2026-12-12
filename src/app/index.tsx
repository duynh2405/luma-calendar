import { Redirect } from 'expo-router';

/** Opening the app lands on the calendar (month view by default). */
export default function Index() {
  return <Redirect href="/calendar" />;
}
