import { Extension } from "@tiptap/core";

export const Indent = Extension.create({
  name: "indent",

  addOptions() {
    return {
      types: ["paragraph", "heading"],
      minLevel: 0,
      maxLevel: 6,
      stepPx: 28,
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const raw = element.style.marginLeft;
              if (!raw) return 0;
              const px = parseInt(raw, 10);
              return Number.isFinite(px)
                ? Math.max(0, Math.round(px / this.options.stepPx))
                : 0;
            },
            renderHTML: (attributes) => {
              if (!attributes.indent || attributes.indent <= 0) return {};
              return {
                style: `margin-left: ${attributes.indent * this.options.stepPx}px`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    const updateIndent =
      (delta) =>
      ({ tr, state, dispatch }) => {
        const { selection } = state;
        let changed = false;

        state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
          if (!this.options.types.includes(node.type.name)) return;
          const current = node.attrs.indent || 0;
          const next = Math.max(
            this.options.minLevel,
            Math.min(this.options.maxLevel, current + delta)
          );
          if (next !== current) {
            changed = true;
            if (dispatch) {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
            }
          }
        });

        if (changed && dispatch) dispatch(tr);
        return changed;
      };

    return {
      indent: () => updateIndent(1),
      outdent: () => updateIndent(-1),
    };
  },
});
