# Shared brand visuals
- The confetti brand pattern lives in BrandConfetti (ConfettiField, ConfettiBurst, `.lx-confetti`) and BrandArt wraps a painted picture with it; reuse these rather than new decoration so branded visuals stay one pattern.
- Each painted picture is registered once in Illustration.tsx and used on one page only; generate a new one instead of reusing, per the owner's no-reuse rule.
- Loading states use LoadingSpinner (the hopping confetti, `.lx-loader`); do not add other spinners on branded screens so waiting looks the same everywhere.
