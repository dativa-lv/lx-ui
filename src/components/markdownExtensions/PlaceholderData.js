import { Node, nodeInputRule, nodePasteRule } from '@tiptap/core';
import { getDisplayTypeColor } from '@/utils/displayTypeUtils';

const neutralColors = new Set(['grey', 'black']);

export function getPlaceholderTypeClass(displayType) {
  const color = getDisplayTypeColor(displayType);
  return `placeholder-${neutralColors.has(color) ? 'label' : color}`;
}

function getPlaceholderClass(dictionary, word) {
  return getPlaceholderTypeClass(dictionary?.find((item) => item.value === word)?.displayType);
}

const PlaceholderData = Node.create({
  name: 'placeholderData',

  addOptions() {
    return {
      inline: true,
      HTMLAttributes: {
        class: 'my-custom-class',
      },
      regexWords: '',

      dictionary: [{}],
    };
  },

  inline() {
    return this.options.inline;
  },

  group() {
    return this.options.inline ? 'inline' : 'block';
  },

  draggable: true,

  addAttributes() {
    return {
      class: {
        default: null,
      },
      content: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'data',
        getAttrs: (node) => ({
          content: node.firstChild.data,
        }),
      },
    ];
  },

  renderHTML({ node }) {
    return ['data', { class: node.attrs.class }, node.attrs?.content];
  },

  addCommands() {
    return {
      setPlaceholderData:
        (options) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              content: options.content,
              class: getPlaceholderClass(this.options.dictionary, options.content),
            },
          }),
    };
  },

  addInputRules() {
    const inputRegex = new RegExp(`(${this.options.regexWords})`);

    return [
      nodeInputRule({
        find: inputRegex,
        type: this.type,
        getAttributes: (match) => {
          const [, content] = match;
          const customClass = getPlaceholderClass(this.options.dictionary, content);

          return { content, class: customClass };
        },
      }),
    ];
  },

  addPasteRules() {
    const pasteRegex = new RegExp(`(${this.options.regexWords})`, 'g');
    return [
      nodePasteRule({
        find: pasteRegex,
        type: this.type,
        getAttributes: (match) => {
          const [, content] = match;
          const customClass = getPlaceholderClass(this.options.dictionary, content);

          return { content, class: customClass };
        },
      }),
    ];
  },
});

export default PlaceholderData;
