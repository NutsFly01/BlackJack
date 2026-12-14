# 🂡 BlackJack – Jetons & Fonds d'écran

Un jeu de BlackJack simple, en HTML/CSS/JS pur (aucune dépendance), jouable directement via GitHub Pages.

## Règles
- Tu commences avec **500 jetons** 🪙.
- Mise avec les jetons (10, 25, 50, 100), puis **Tirer**, **Rester** ou **Doubler**.
- Gagner paie 1:1, un **BlackJack** paie 3:2, l'égalité rend la mise.
- Le croupier tire jusqu'à 17.
- Si tu tombes à 0, tu reçois un bonus de 100 jetons.

## Sabot & comptage des cartes
- Comme au casino, les cartes viennent d'un **sabot** de plusieurs paquets mélangés ensemble (6 par défaut, réglable : 1, 2, 4, 6 ou 8).
- La première carte est brûlée, et une **carte de coupe** est placée à 75 % du sabot : quand elle sort, le sabot est remélangé à la fin de la main.
- Le sabot ne se remélange pas entre les mains, donc **tu peux compter les cartes** (méthode Hi-Lo : 2-6 = +1, 7-9 = 0, 10-A = −1).
- Le compte est caché par défaut ; le bouton « Vérifier mon compte » affiche le compte courant et le compte réel (compte ÷ paquets restants) pour vérifier le tien.

## Boutique
Les jetons servent à acheter des **fonds d'écran** dans la boutique 🛒.
Ta progression (jetons, fonds achetés) est sauvegardée dans le navigateur.

## Jouer
Ouvre `index.html`, ou la page GitHub Pages du dépôt.
