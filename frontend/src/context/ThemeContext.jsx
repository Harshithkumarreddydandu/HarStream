import { createContext, useEffect, useState } from "react";
import theme from "../theme/theme";
import colors from "../theme/colors";

// eslint-disable-next-line react-refresh/only-export-components
export const ThemeContext = createContext({
	theme: "dark",
	setTheme: () => {},
	toggleTheme: () => {},
});

export function ThemeProvider({ children }) {
	const [mode, setMode] = useState(() => {
		try {
			return localStorage.getItem("harstream_theme") || "dark";
		} catch {
			return "dark";
		}
	});

	useEffect(() => {
		const root = document.documentElement;
		const apply = (c) => {
			root.style.setProperty("--hs-background", c.background);
			root.style.setProperty("--hs-surface", c.surface);
			root.style.setProperty("--hs-card", c.card);
			root.style.setProperty("--hs-glass", c.glass);
			root.style.setProperty("--hs-primary", c.primary);
			root.style.setProperty("--hs-secondary", c.secondary);
			root.style.setProperty("--hs-text", c.text);
			root.style.setProperty("--hs-text-secondary", c.textSecondary);
			root.style.setProperty("--hs-border", c.border);
			root.style.setProperty("--hs-gradient", c.gradient);
			root.style.setProperty("--hs-navbar-height", theme.navbarHeight);
		};

		// For now both dark and light use same palette file; future expansion possible
		apply(colors);
		document.documentElement.setAttribute("data-hs-theme", mode);
		try {
			localStorage.setItem("harstream_theme", mode);
		} catch {
			// Storage is unavailable in some environments; ignore gracefully.
		}
	}, [mode]);

	const setTheme = (value) => {
		if (!value) return;
		setMode(value);
	};

	const toggleTheme = () => setMode((m) => (m === "dark" ? "light" : "dark"));

	return (
		<ThemeContext.Provider value={{ theme: mode, setTheme, toggleTheme }}>
			{children}
		</ThemeContext.Provider>
	);
}

export default ThemeProvider;
