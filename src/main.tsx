import { render } from 'preact';
import { SafeApp } from './ui/App';
import './ui/theme.css';

render(<SafeApp />, document.getElementById('app')!);
