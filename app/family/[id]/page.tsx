import ProfileScreen from '@/components/app/ProfileScreen';

export default function Page({ params }: { params: { id: string } }) {
  return <ProfileScreen id={params.id} />;
}
