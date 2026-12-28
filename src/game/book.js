function openBook({ pages, unlocked, selected, onSelect, onClose }) {
  const opener = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'discovery-book';
  dialog.setAttribute('aria-labelledby', 'discovery-book-title');
  const heading = node('h2', '', 'Collection book');
  heading.id = 'discovery-book-title';

  function node(tag, className = '', text = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function button(text, className = '') {
    const element = node('button', className, text);
    element.type = 'button';
    return element;
  }

  const close = button('Done');
  close.autofocus = true;
  close.addEventListener('click', () => dialog.close());
  const header = node('header', 'book-header');
  header.append(heading, close);

  const navigation = node('nav', 'book-worlds');
  navigation.setAttribute('aria-label', 'Collection pages');
  const content = node('section', 'book-content');
  content.setAttribute('aria-labelledby', 'book-world-name');
  content.tabIndex = 0;
  const footer = node('footer', 'book-footer');
  dialog.append(header, navigation, content, footer);
  let chosenWorld;

  const pageButtons = pages.map((page, index) => {
    const locked = index < pages.length - 1 && index > unlocked && index !== Discoveries.beach;
    const label = button('');
    const icon = node('span', 'book-world-icon', locked ? '🔒' : page.icon);
    icon.setAttribute('aria-hidden', 'true');
    label.append(icon, node('span', '', page.name));
    if (locked) label.setAttribute('aria-label', page.name + ', locked');
    label.addEventListener('click', () => showPage(index));
    navigation.append(label);
    return label;
  });

  function showPage(index) {
    const page = pages[index];
    const locked = index < pages.length - 1 && index > unlocked && index !== Discoveries.beach;
    const worldName = node('h3', 'book-world-name', page.name);
    worldName.id = 'book-world-name';
    content.replaceChildren(worldName);
    pageButtons.forEach((element, i) => element.setAttribute('aria-current', i === index ? 'page' : 'false'));
    footer.replaceChildren();
    footer.hidden = true;
    content.scrollTop = 0;

    if (locked) {
      const message = node('p', 'book-progress', 'Finish a run in ' + pages[index - 1].name + ' to unlock ' + page.name + '.');
      content.append(message);
      return;
    }

    const itemCount = page.items.filter(item => item.found).length;
    if (page.challenges.length) {
      content.append(node('h4', '', 'Challenges'));
      const goals = node('ul', 'book-goals');
      for (const challenge of page.challenges) {
        const goal = node('li', challenge.done ? 'book-goal-done' : '');
        goal.append(
          node('span', 'book-goal-status', challenge.done ? '✓' : '○'),
          node('span', 'book-visually-hidden', challenge.done ? 'Complete. ' : 'Incomplete. '),
          node('span', '', challenge.label),
          node('span', 'book-count', challenge.progress + ' / ' + challenge.target)
        );
        goal.firstChild.setAttribute('aria-hidden', 'true');
        goals.append(goal);
      }
      content.append(goals);
    }

    content.append(node('h4', '', 'Discoveries'));
    content.append(node('p', 'book-progress', itemCount + ' of ' + page.items.length + ' discovered'));
    const discoveries = node('ul', 'book-discoveries');
    for (const item of [...page.items].sort((a, b) => Number(b.found) - Number(a.found))) {
      const entry = node('li', item.found ? 'book-discovered' : 'book-undiscovered');
      const icon = node('span', 'book-item-icon', item.found ? item.icon : '?');
      icon.setAttribute('aria-hidden', 'true');
      entry.append(icon, node('span', 'book-visually-hidden', item.found ? 'Found ' : 'Missing '), node('span', '', item.name));
      discoveries.append(entry);
    }
    content.append(discoveries);

    if (index < pages.length - 1) {
      const choose = button('Choose ' + page.name, 'book-choose');
      choose.addEventListener('click', () => {
        chosenWorld = index;
        dialog.close();
      });
      footer.append(choose);
      footer.hidden = false;
    }
  }

  dialog.addEventListener('keydown', event => {
    // Keep the game's document-level keyboard handlers out of the open book.
    event.stopPropagation();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (chosenWorld === undefined) onClose?.();
    else onSelect?.(chosenWorld);
    if (opener instanceof HTMLElement && opener.isConnected && document.activeElement === document.body) {
      opener.focus({ preventScroll: true });
    }
  });

  const firstPage = Number.isInteger(selected) && selected >= 0 && selected < pages.length ? selected : 0;
  showPage(firstPage);
  document.body.append(dialog);
  dialog.showModal();
  // On a narrow screen the current world may lie beyond the visible tabs.
  const current = pageButtons[firstPage];
  navigation.scrollLeft = current.offsetLeft - (navigation.clientWidth - current.offsetWidth) / 2;
}
