
import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
		"./node_modules/@relume_io/relume-ui/dist/**/*.{js,ts,jsx,tsx}",
	],
	prefix: "",
	presets: [require("@relume_io/relume-tailwind")],
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			boxShadow: { dashboard: 'var(--dashboard-shadow)' },
		fontFamily: {
			inter: ['Inter', 'sans-serif'],
			'public-sans': ['Public Sans', 'sans-serif'],
			'urbanist': ['Urbanist', 'sans-serif'],
			'fraunces': ['Fraunces', 'ui-serif', 'Georgia', 'serif'],
		},
			colors: {
				'action-ink': 'hsl(var(--action-ink))',
				'action-paper': 'hsl(var(--action-paper))',
				'action-blue': 'hsl(var(--action-blue))',
				'action-on-blue': 'hsl(var(--action-on-blue))',
				mango: 'hsl(var(--lansa-mango))',
				coral: 'hsl(var(--lansa-coral))',
				lagoon: 'hsl(var(--lansa-lagoon))',
				'dashboard-ink': 'hsl(var(--dashboard-ink))',
				'home-mist': { DEFAULT: 'hsl(var(--home-mist))', deep: 'hsl(var(--home-mist-deep))' },
				'dashboard-on-ink': 'hsl(var(--dashboard-on-ink))',
				'dashboard-soft-ink': 'hsl(var(--dashboard-soft-ink))',
				'dashboard-blue-surface': 'hsl(var(--dashboard-blue-surface))',
				'dashboard-orange-surface': 'hsl(var(--dashboard-orange-surface))',
				'dashboard-blue-text': 'hsl(var(--dashboard-blue-text))',
				'dashboard-orange-text': 'hsl(var(--dashboard-orange-text))',
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				},
				'lansa-muted': {
					DEFAULT: 'hsl(var(--lansa-muted))',
					foreground: 'hsl(var(--lansa-muted-foreground))'
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				// Mobile-optimized animations
				'mobile-slide-up': {
					'0%': {
						transform: 'translateY(100%)',
						opacity: '0'
					},
					'100%': {
						transform: 'translateY(0)',
						opacity: '1'
					}
				},
				'mobile-slide-down': {
					'0%': {
						transform: 'translateY(-100%)',
						opacity: '0'
					},
					'100%': {
						transform: 'translateY(0)',
						opacity: '1'
					}
				},
				'mobile-scale-in': {
					'0%': {
						transform: 'scale(0.9)',
						opacity: '0'
					},
					'100%': {
						transform: 'scale(1)',
						opacity: '1'
					}
				},
				'mobile-bounce-in': {
					'0%': {
						transform: 'scale(0.3)',
						opacity: '0'
					},
					'50%': {
						transform: 'scale(1.05)',
						opacity: '1'
					},
					'70%': {
						transform: 'scale(0.9)'
					},
					'100%': {
						transform: 'scale(1)'
					}
				},
				'mobile-pulse': {
					'0%, 100%': {
						transform: 'scale(1)',
						opacity: '1'
					},
					'50%': {
						transform: 'scale(1.05)',
						opacity: '0.8'
					}
				},
				'mobile-wiggle': {
					'0%, 7%': { transform: 'rotateZ(0)' },
					'15%': { transform: 'rotateZ(-15deg)' },
					'20%': { transform: 'rotateZ(10deg)' },
					'25%': { transform: 'rotateZ(-10deg)' },
					'30%': { transform: 'rotateZ(6deg)' },
					'35%': { transform: 'rotateZ(-4deg)' },
					'40%, 100%': { transform: 'rotateZ(0)' }
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				// Mobile animations
				'mobile-slide-up': 'mobile-slide-up 0.4s ease-out',
				'mobile-slide-down': 'mobile-slide-down 0.4s ease-out',
				'mobile-scale-in': 'mobile-scale-in 0.3s ease-out',
				'mobile-bounce-in': 'mobile-bounce-in 0.6s ease-out',
				'mobile-pulse': 'mobile-pulse 2s ease-in-out infinite',
				'mobile-wiggle': 'mobile-wiggle 1s ease-in-out'
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
