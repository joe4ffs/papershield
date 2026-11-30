// Styling preserves the exact text nodes used by review and request checks.
export function DocumentText({
  text,
  placeholders,
}: {
  text: string;
  placeholders: Readonly<Record<string, string>>;
}) {
  return text.split(/(\[[A-Z]+_\d+\])/g).map((part, index) =>
    Object.hasOwn(placeholders, part) ? (
      <span className="placeholder" key={index}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}
