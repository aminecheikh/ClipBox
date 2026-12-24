import { useEffect, useRef, useState } from 'react';

type Props = { name: string; token: string; onClose: () => void };

const canShare = 'share' in navigator;

/** Copies the link, or selects it when the browser says no. Null before anybody tried. */
function useCopy(link: string) {
  const field = useRef<HTMLInputElement>(null);
  const [isCopied, setIsCopied] = useState<boolean | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setIsCopied(true);
    } catch {
      field.current?.select();
      setIsCopied(false);
    }
  };
  return { field, isCopied, copy };
}

/** The link is only here, for as long as the window is open. */
export function NewLink({ name, token, onClose }: Props) {
  const link = `${window.location.origin}/join#${token}`;
  const { field, isCopied, copy } = useCopy(link);
  const copyButton = useRef<HTMLButtonElement>(null);
  useEffect(() => copyButton.current?.focus(), []);

  // Whoever closes the share window has changed their mind, which is fine.
  const share = () => navigator.share({ url: link }).catch(() => undefined);

  return (
    <>
      <h2>
        A link for <bdi>{name}</bdi>
      </h2>
      <input
        ref={field}
        aria-label="The link"
        value={link}
        readOnly
        onFocus={(event) => event.target.select()}
      />
      <p role="status" className={isCopied === false ? undefined : 'unseen'}>
        {isCopied && 'Copied!'}
        {isCopied === false && "Your browser won't let me copy. The link is selected, so you can."}
      </p>
      <p>
        Send this in a private chat. Whoever opens it first can take the account. It works once, for
        24 hours.
      </p>
      <div className="row">
        <button ref={copyButton} type="button" className="main" onClick={() => void copy()}>
          {isCopied ? 'Copied!' : 'Copy link'}
        </button>
        {canShare && (
          <button type="button" onClick={() => void share()}>
            Share
          </button>
        )}
        <button type="button" onClick={onClose}>
          Done
        </button>
      </div>
    </>
  );
}
