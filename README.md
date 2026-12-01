# Тихий — кофейня

React 19, Vite, TypeScript, Tailwind 4, Motion, React Three Fiber.

## Запуск

`pnpm install`, затем `pnpm dev`. Production: `pnpm build`.

## Проверки

TypeScript и production-сборка проходят. В браузере проверены 3D-чашки и отсутствие горизонтального переполнения текста на 320 и 390 px.

Проверенные пары текста и фона: Cream/Latte-Brown 6.72:1, Oat/Mocha 8.28:1, Cream/DeepMatcha 5.65:1, Espresso/светлая карамель 6.49:1, коричневый/Oat-подобный фон 6.03:1, Oat/DeepMatcha 4.55:1.

MotionScore недоступен без завершённой авторизации Motion+. Сборка предупреждает о крупном JS-бандле из-за Three.js. Это не полный аудит WCAG. Название, тексты и email демонстрационные; реальный адрес кофейни не предоставлен. General Sans и Bricolage Grotesque загружаются с внешних сервисов; для кириллицы возможен fallback Manrope.

## Эффекты

Swipe CTA используют Motion spring и keyboard focus. Заголовки появляются по словам, со статичным SSR/reduced-motion вариантом. R3F обновляет поверхность жидкости и частицы без React setState на каждом кадре. На телефонах частицы отключены; reduced motion использует статичный demand-render. Налив и растворение — стилизованные визуальные эффекты, не физическая симуляция жидкости.
