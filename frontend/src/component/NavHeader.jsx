// navigation header

import AuthState from '@/component/auth/AuthState.jsx';

export default function NavHeader() {
	return (
	<header>
		<button id='menu-button'>Menu</button>
		<h1>Hexfall</h1>
		<AuthState />
	</header>
	);
}
