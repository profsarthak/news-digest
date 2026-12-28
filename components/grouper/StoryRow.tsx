import { Tag } from "@/components/brand/Tag";
import type { Story } from "@/lib/grouper/types";
import { alsoLinks } from "@/lib/grouper/view";
import { ReadToggle } from "./ReadToggle";

type Props = { story: Story; tickable?: boolean };

// One story: the version to open, then the same story elsewhere.
export function StoryRow({ story, tickable = false }: Props) {
  const { lead } = story;
  const links = alsoLinks(story);
  return (
    <li className="group flex border-t-[1.5px] border-ink-900 py-4 pr-4">
      {tickable ? (
        <div className="-mt-2.5 w-12 shrink-0 pl-1">
          <ReadToggle url={lead.url} title={lead.title} />
        </div>
      ) : (
        <div className="w-4 shrink-0" />
      )}
      <div className="min-w-0 flex-1">
        {tickable && story.update && (
          <p className="mb-2 font-mono text-[11px] uppercase leading-none tracking-[0.06em] text-ink-600">
            Update to an earlier story
          </p>
        )}
        <a href={lead.url} target="_blank" rel="noopener noreferrer" className="group/link block">
          <h3
            className={`font-display font-semibold leading-[1.18] tracking-[-0.02em] text-ink-900 group-has-checked:text-ink-500 group-has-checked:line-through group-has-checked:decoration-muted-fg ${tickable ? "text-[19px]" : "text-base"}`}
          >
            {lead.title}
          </h3>
          {tickable && lead.blurb && (
            <p className="mt-2 line-clamp-2 font-body text-[14px] leading-normal text-ink-700 group-has-checked:hidden">
              {lead.blurb}
            </p>
          )}
          <span className="mt-2.5 block py-1 font-mono text-[11px] uppercase leading-none tracking-[0.06em] text-orange-700 group-hover/link:underline">
            Read in {lead.paper}{" "}&#8599;
          </span>
        </a>
        {links.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {links.map((l) => (
              <li key={l.url}>
                <Tag href={l.url}>
                  {l.label === "Explained" ? "Explained" : `Also: ${l.label}`}
                </Tag>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
