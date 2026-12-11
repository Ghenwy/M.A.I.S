'use strict';

const { h } = require('./h.js');

// Card of one user: a single button that selects the user.
function UserCard({ user, isSelected, onSelect }) {
  const selected = isSelected === true;
  const className = selected ? 'user-card user-card--selected' : 'user-card';
  const handleClick = () => {
    onSelect(user.id);
  };

  // A native button is focusable and answers Enter and Space on its own.
  return h(
    'button',
    { type: 'button', className, 'aria-pressed': selected, onClick: handleClick },
    h('span', { className: 'user-card__name' }, user.name),
    h('span', { className: 'user-card__email' }, user.email),
  );
}

module.exports = { UserCard };
