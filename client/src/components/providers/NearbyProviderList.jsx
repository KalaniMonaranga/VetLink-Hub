import { NearbyProviderCard } from './NearbyProviderCard';

export function NearbyProviderList({ providers, selectedProviderId, onSelectProvider }) {
  return (
    <ul className="nearby-provider-list">
      {providers.map((provider) => (
        <NearbyProviderCard
          key={provider.providerId}
          provider={provider}
          isSelected={provider.providerId === selectedProviderId}
          onSelect={onSelectProvider}
        />
      ))}
    </ul>
  );
}
