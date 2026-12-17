import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';

import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useInteractionStore } from '@/stores/interactionStore';

export const useInteractionRouteSelection = (): void => {
  const navigate = useNavigate();
  const { name } = useParams<{ name?: string }>();

  const hasLoaded = useInteractionStore((state) => state.hasLoaded);
  const interactions = useInteractionStore((state) => state.interactions);
  const selectedName = useInteractionEditorStore((state) => state.selectedName);

  useEffect(() => {
    if (!name || !hasLoaded) return;

    const interactionExists = interactions.some(
      (interaction) => interaction.name === name,
    );

    if (!interactionExists) {
      void navigate('/interaction-editor', { replace: true });
      return;
    }

    if (selectedName !== name) {
      useInteractionEditorStore.getState().select(name);
    }
  }, [hasLoaded, interactions, name, navigate, selectedName]);
};
