import AuthLayout from '../components/AuthLayout';
import BrandHeader from '../components/BrandHeader';
import ScreenHeading from '../components/ScreenHeading';
import useAuth from '../hooks/useAuth';

export default function HomeScreen() {
  const { user } = useAuth();

  return (
    <AuthLayout centered header={<BrandHeader />}>
      <ScreenHeading
        eyebrow="Your trips"
        title={`Hi, ${user.name}.`}
        subtitle="Your trips will show up here."
      />

    </AuthLayout>
  );
}
