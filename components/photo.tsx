import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/utils";

/**
 * A photograph on a public page: one frame and one corner radius everywhere.
 * Give it an aspect ratio or a height; the picture fills the frame.
 *
 * The files are in assets/photos, with their sources and licence beside them.
 */
export function Photo({
  src,
  alt,
  sizes,
  eager = false,
  className,
  imageClassName,
}: {
  src: StaticImageData;
  alt: string;
  /** How wide it is shown, so a phone does not fetch a desktop's picture. */
  sizes: string;
  /** For a picture seen before any scrolling. */
  eager?: boolean;
  className?: string;
  /** Mostly for object-position, to keep faces in the crop. */
  imageClassName?: string;
}) {
  return (
    <div className={cn("bg-muted relative overflow-hidden rounded-3xl", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        placeholder="blur"
        {...(eager ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
        className={cn("object-cover dark:brightness-90", imageClassName)}
      />
    </div>
  );
}
