import { useMedia } from "@shared/hooks/domHooks";

// Same boundary as Tailwind's `max-tablet:` variant.
export const PHONE_MEDIA_QUERY = "(width < 56.25rem)";

export function usePhoneLayout() {
  return useMedia(PHONE_MEDIA_QUERY);
}
