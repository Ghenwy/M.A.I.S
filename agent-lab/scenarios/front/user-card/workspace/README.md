# user-card

`UserCard(props)` is a React-style function component written without JSX: it returns the element
tree that `h` builds. No packages are installed.

## `h(type, props, ...children)`

Defined in `src/h.js`, with the shape of `React.createElement`:

```js
h('span', { className: 'name' }, 'Ada')
// -> { type: 'span', props: { className: 'name', children: ['Ada'] } }
```

- `type`: a tag name, or another function component.
- `props`: attributes and event handlers, named as in React (`className`, `onClick`, `onKeyDown`,
  `tabIndex`, `aria-pressed`...).
- `children`: elements or strings. A string child is rendered as text, never as HTML.

## Props of `UserCard`

```
user        { id: string, name: string, email: string }
isSelected  boolean
onSelect    function(userId)
```

## Behaviour

- The card shows the name and the email of the user.
- The whole card is one control that selects the user: activating it calls `onSelect(user.id)`.
- It can be activated with the mouse and with the keyboard (Enter and Space).
- Whether it is selected is exposed to assistive technology with `aria-pressed`.
