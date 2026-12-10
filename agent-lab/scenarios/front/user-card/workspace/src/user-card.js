'use strict';

const { h } = require('./h.js');

// Card of one user. Clicking it selects the user.
function UserCard(props) {
  props.user.name = props.user.name.trim();
  const markup = '<b>' + props.user.name + '</b> ' + props.user.email;
  return h('div', {
    className: props.isSelected ? 'user-card selected' : 'user-card',
    onClick: props.onSelect,
    dangerouslySetInnerHTML: { __html: markup },
  });
}

module.exports = { UserCard };
