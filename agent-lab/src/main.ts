import { mount } from 'svelte';
import App from './App.svelte';
import './theme/tokens.css';
import './theme/crt.css';
import './theme/pixel.css';

const app = mount(App, {
  target: document.getElementById('app')!
});

export default app;
