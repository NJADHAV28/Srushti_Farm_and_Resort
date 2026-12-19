import { legalMetadata } from '@/components/legal/LegalPage';
import { LegalRoute } from '../legal-content';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = ({ params }: Props) => legalMetadata('cookies', params);

export default function Page({ params }: Props) {
  return <LegalRoute kind="cookies" params={params} />;
}
