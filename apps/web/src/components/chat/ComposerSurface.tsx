import type { ComponentProps } from "react";

import { cn } from "~/lib/utils";

/** Colors of the card and its frame. A portaled menu sits outside the shell, so it repeats them. */
const surfaceVars = cn(
  "[--chat-composer-glass-surface:var(--card)] [--chat-composer-outline:rgb(0_0_0/8%)] [--chat-composer-contrast-outline:color-mix(in_srgb,var(--chat-composer-outline),var(--foreground)_var(--appearance-contrast-border-boost))]",
  "dark:[--chat-composer-glass-surface:var(--surface-raised)] dark:[--chat-composer-highlight:rgb(255_255_255/3%)] dark:[--chat-composer-outline:color-mix(in_srgb,var(--color-white)_5%,transparent)]",
  "[html[data-theme-id]_&]:[--chat-composer-glass-surface:var(--app-theme-surface-raised)] [html[data-theme-id]_&]:[--chat-composer-outline:var(--app-theme-toolbar-border)]",
  "dark:[html[data-theme-id]:not([data-theme-id=t3-chat])_&]:[--chat-composer-highlight:color-mix(in_srgb,var(--app-theme-input)_12%,transparent)] dark:[html[data-theme-id]:not([data-theme-id=t3-chat])_&]:[--chat-composer-outline:color-mix(in_srgb,var(--app-theme-input)_30%,var(--background))]",
  "dark:[html[data-theme-id=t3-chat]_&]:[--chat-composer-highlight:color-mix(in_srgb,#432d48_12%,transparent)] dark:[html[data-theme-id=t3-chat]_&]:[--chat-composer-outline:#241e28]",
  "[--chat-composer-frame-surface:color-mix(in_oklab,var(--chat-composer-glass-surface),var(--foreground)_12%)]",
  "[--chat-composer-frame-gap:--spacing(0.5)] [--chat-composer-frame-radius:calc(var(--radius-2xl)+var(--chat-composer-frame-gap))]",
  // Tone alone separates the layers; lines appear only when Appearance Contrast is raised.
  "[--chat-composer-frame-outline:color-mix(in_srgb,transparent,var(--foreground)_var(--appearance-contrast-border-boost))]",
);

const shellFill =
  "before:pointer-events-none before:absolute before:bg-(--chat-composer-shell-surface)/(--glass-opacity) before:glass-backdrop not-supports-[((backdrop-filter:blur(1px))_or_(-webkit-backdrop-filter:blur(1px)))]:before:bg-(--chat-composer-shell-surface)";

/**
 * A context row, an attached banner or an open menu turns the shell into a frame one tone apart
 * from the card. Without a context row the frame is drawn outside the box, so the card stays put.
 */
function Shell({
  contextRow = false,
  className,
  ...props
}: ComponentProps<"div"> & { contextRow?: boolean }) {
  return (
    <div
      data-slot="composer-shell"
      data-context-row={contextRow || undefined}
      className={cn(
        "@container/composer-surface group/composer-surface relative isolate mx-auto w-full max-w-(--chat-content-max-width)",
        surfaceVars,
        shellFill,
        "[--chat-composer-drawer-inset:1.375rem] [--chat-composer-frame-outset:0px] [--chat-composer-frame-covered:0px] [--chat-composer-stash-tab-height:--spacing(9.5)] sm:[--chat-composer-stash-tab-height:--spacing(8.5)]",
        "before:inset-[calc(-1*var(--chat-composer-frame-outset))] before:top-[calc(var(--chat-composer-frame-covered)-var(--chat-composer-frame-outset))] before:z-0 before:rounded-2xl [--chat-composer-shell-surface:var(--chat-composer-glass-surface)]",
        "data-context-row:p-(--chat-composer-frame-gap) not-data-context-row:has-data-composer-popup:[--chat-composer-frame-outset:var(--chat-composer-frame-gap)]",
        "data-context-row:before:rounded-(--chat-composer-frame-radius) data-context-row:before:border data-context-row:before:border-(--chat-composer-frame-outline) data-context-row:[--chat-composer-shell-surface:var(--chat-composer-frame-surface)]",
        "has-data-composer-popup:before:rounded-(--chat-composer-frame-radius) has-data-composer-popup:before:border has-data-composer-popup:before:border-(--chat-composer-frame-outline) has-data-composer-popup:[--chat-composer-shell-surface:var(--chat-composer-frame-surface)]",
        "has-data-composer-menu:before:rounded-t-none! has-data-composer-menu:before:border-t-0!",
        // The stash menu has its own header, so it takes the place of a stash tab that is alone in the head.
        "has-data-composer-stash-open:not-has-data-[slot=composer-banner-attachment]:[--chat-composer-frame-covered:var(--chat-composer-stash-tab-height)]",
        className,
      )}
      {...props}
    />
  );
}

/** A portaled menu that continues the frame upward. It must end exactly where the frame starts. */
export const composerMenuSurfaceClassName = cn(
  surfaceVars,
  shellFill,
  "isolate px-(--chat-composer-frame-gap) pt-(--chat-composer-frame-gap) before:inset-0 before:-z-1 before:rounded-t-(--chat-composer-frame-radius) before:border before:border-b-0 before:border-(--chat-composer-frame-outline) [--chat-composer-shell-surface:var(--chat-composer-frame-surface)]",
);

const outlineClasses =
  "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border";

function Host({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="composer-host"
      className={cn(
        "relative z-10 w-full rounded-2xl shadow-composer dark:shadow-none",
        outlineClasses,
        "after:z-1 after:border-(--chat-composer-contrast-outline) dark:after:inset-shadow-2xs dark:after:inset-shadow-(color:--chat-composer-highlight)",
        "before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:hidden before:rounded-2xl before:bg-(--chat-composer-glass-surface)/(--glass-opacity)",
        "group-data-context-row/composer-surface:shadow-none group-data-context-row/composer-surface:before:block group-data-context-row/composer-surface:after:border-(--chat-composer-frame-outline) dark:group-data-context-row/composer-surface:after:inset-shadow-none",
        "group-has-data-composer-popup/composer-surface:shadow-none group-has-data-composer-popup/composer-surface:before:block group-has-data-composer-popup/composer-surface:after:border-(--chat-composer-frame-outline) dark:group-has-data-composer-popup/composer-surface:after:inset-shadow-none",
        // Attached banners share this box with the card, so the main surface draws the card instead.
        "group-has-data-[composer-banner-surface=attached]/composer-surface:before:hidden! group-has-data-[composer-banner-surface=attached]/composer-surface:after:hidden",
        className,
      )}
      {...props}
    />
  );
}

export function composerMainSurfaceClassName(className?: string) {
  return cn(
    "group relative z-10 rounded-2xl p-px",
    outlineClasses,
    "after:z-20 after:hidden after:border-(--chat-composer-frame-outline)",
    "group-has-data-[composer-banner-surface=attached]/composer-surface:bg-(--chat-composer-glass-surface)/(--glass-opacity) group-has-data-[composer-banner-surface=attached]/composer-surface:after:block",
    "group-has-data-[composer-banner-surface=attached]/composer-surface:glass-backdrop",
    "group-has-data-[composer-banner-surface=attached]/composer-surface:shadow-composer dark:group-has-data-[composer-banner-surface=attached]/composer-surface:shadow-none",
    "not-supports-[((backdrop-filter:blur(1px))_or_(-webkit-backdrop-filter:blur(1px)))]:group-has-data-[composer-banner-surface=attached]/composer-surface:bg-(--chat-composer-glass-surface)",
    "group-has-data-[composer-banner-surface=attached]/composer-surface:**:data-[chat-composer-mobile-collapsed=true]:min-h-[calc(1rem+1px)]",
    className,
  );
}

/** The row in the frame's foot, under the card (environment, worktree, branch). */
function ContextStrip({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="composer-context-strip"
      className={cn(
        "group/composer-context relative flex w-full items-center gap-2 overflow-x-clip px-2 pt-1.5 pb-0.5 text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export const ComposerSurface = { Shell, Host, ContextStrip };
