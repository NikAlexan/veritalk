import { Link, type Href } from 'expo-router';

import { Button } from '@/components/button';

export type LinkButtonProps = {
  href: Href;
  label: string;
  primary?: boolean;
};

export function LinkButton({ href, label, primary }: LinkButtonProps) {
  return (
    <Link href={href} asChild>
      <Button label={label} primary={primary} />
    </Link>
  );
}
