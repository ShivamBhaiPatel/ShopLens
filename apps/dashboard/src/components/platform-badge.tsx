interface PlatformBadgeProps {
  platform: string;
}

export function PlatformBadge({ platform }: PlatformBadgeProps) {
  return (
    <span className={`platform-badge platform-${platform}`}>
      {platform}
    </span>
  );
}
