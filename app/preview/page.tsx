import { redirect } from 'next/navigation';

/** The design-direction studio was retired once one design was chosen. */
export default function Page() {
  redirect('/');
}
