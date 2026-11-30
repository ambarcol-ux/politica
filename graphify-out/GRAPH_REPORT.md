# Graph Report - politica  (2026-11-30)

## Corpus Check
- 218 files · ~55,760 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 6, .example 2, .toml 1)

## Summary
- 1130 nodes · 2811 edges · 71 communities (48 shown, 23 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 101 edges (avg confidence: 0.85)
- Token cost: 105,768 input · 0 output

## Community Hubs (Navigation)
- Autenticación y páginas de cuenta
- Tabla de usuarios admin
- Docs para agentes y README
- Subida de archivos S3
- App raíz y cookies
- Rutas del panel admin
- Operaciones de campaña
- Componente Alert
- Métodos de autenticación
- Acordeón y FAQ
- Notificaciones toast
- Demo IA: tareas
- Pagos Lemon Squeezy
- Webhook de Paddle
- Validación de variables
- Dashboard de analítica
- Dependencias de producción
- Componente Card
- Checkout de Paddle
- Planes de pago
- Dependencias de desarrollo
- Resultado de checkout
- Paquetes de la app
- Checkout Lemon Squeezy
- Config de shadcn/ui
- Spec principal de Wasp
- Formularios
- Imágenes de la landing
- Stripe API y webhook
- TS config src
- Página demo IA
- TS config Wasp
- Operaciones de pago
- Checkout de Polar
- Validación y usuarios
- Analítica Plausible
- Acciones CRUD campaña
- Datos demo de campaña
- Spec de analítica
- Ajustes del admin
- Logos de clientes
- Config de Vercel
- Esquema de horario IA
- Página de cuenta
- Google Analytics
- Script de build Vercel
- Función API Vercel
- Formulario de tareas IA
- TS config raíz
- Skill add-wasp-skills
- ApexCharts
- Cliente S3
- class-variance-authority
- Google Analytics Data
- ky
- Prettier
- Radix Accordion
- Radix Checkbox
- Radix Select
- Radix Separator
- Radix Switch
- react-apexcharts
- react-dom
- Tailwind CSS
- Equipos y aislamiento
- Config main.wasp
- Pendiente: día de elecciones
- Pendiente: importar Excel
- Pendiente: Ley 1581

## God Nodes (most connected - your core abstractions)
1. `cn()` - 119 edges
2. `react` - 52 edges
3. `Button()` - 34 edges
4. `Card()` - 29 edges
5. `ensureArgsSchemaOrThrowHttpError()` - 29 edges
6. `lucide-react` - 28 edges
7. `CardContent()` - 27 edges
8. `FileUploadPage()` - 23 edges
9. `toast()` - 22 edges
10. `zod` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Running locally (wasp start db, wasp start, migrate-dev)` --semantically_similar_to--> `Local setup (wasp start db, migrate-dev, seed, start)`  [INFERRED] [semantically similar]
  app/README.md → README.md
- `Site llms.txt template (core pages, docs)` --references--> `Open SaaS template (wasp-v0.26-template, MIT)`  [INFERRED]
  app/public/llms.txt → README.md
- `Open SaaS agent instructions (AGENTS.md)` --references--> `Open SaaS template (wasp-v0.26-template, MIT)`  [INFERRED]
  app/AGENTS.md → README.md
- `AnalyticsDashboardPage()` --indirect_call--> `getDailyStats()`  [INFERRED]
  app/src/admin/dashboards/analytics/AnalyticsDashboardPage.tsx → app/src/analytics/operations.ts
- `UsersTable()` --indirect_call--> `getPaginatedUsers()`  [INFERRED]
  app/src/admin/dashboards/users/UsersTable.tsx → app/src/user/operations.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Campaign module screens** — readme_resumen_screen, readme_votantes_screen, readme_lideres_screen, readme_eventos_screen, readme_asistencia_screen, readme_qr_public_registration [EXTRACTED 1.00]
- **Agent guidance to fetch Open SaaS LLMs.txt docs** — app_agents_open_saas_agent_instructions, app_claude_open_saas_agent_instructions, app_agents_skills_getting_started_skill_getting_started, app_agents_skills_guided_tour_skill_guided_tour, app_agents_skills_getting_started_skill_open_saas_llms_txt [INFERRED 0.85]
- **Sede admin CRUD flow** — boceto_asistencia_guardarsede, boceto_asistencia_editar, boceto_asistencia_borrar, boceto_asistencia_limpiarform, boceto_asistencia_pintarsedes, boceto_asistencia_sedes [EXTRACTED 1.00]

## Communities (71 total, 23 thin omitted)

### Community 0 - "Autenticación y páginas de cuenta"
Cohesion: 0.06
Nodes (48): AuthPageLayout(), EmailVerificationPage(), PasswordResetPage(), RequestPasswordResetPage(), useRedirectIfLoggedIn(), LoginPage(), SignupPage(), CampaignDashboardPage() (+40 more)

### Community 1 - "Tabla de usuarios admin"
Cohesion: 0.08
Nodes (27): DropdownEditDelete(), AdminSwitch(), UsersTable(), LoadingSpinner(), DropdownMenu(), DropdownMenuCheckboxItem(), DropdownMenuContent(), DropdownMenuItem() (+19 more)

### Community 2 - "Docs para agentes y README"
Cohesion: 0.05
Nodes (41): Open SaaS agent instructions (AGENTS.md), getting-started skill, Open SaaS docs LLMs.txt index (docs.opensaas.sh/llms.txt), Wasp installation check (wasp version), guided-tour skill, Wasp docs LLMs.txt index (wasp.sh/llms.txt), Open SaaS agent instructions (CLAUDE.md), Site llms.txt template (core pages, docs) (+33 more)

### Community 3 - "Subida de archivos S3"
Cohesion: 0.07
Nodes (30): fileUploadSpec, AllowedFileTypes, FileWithValidType, getFileUploadFormData(), isFileWithAllowedFileType(), uploadFileWithProgress(), validateFile(), handleUpload() (+22 more)

### Community 4 - "App raíz y cookies"
Cohesion: 0.09
Nodes (30): vanilla-cookieconsent@^3.0.1, App(), CookieConsentBanner(), getConfig(), Window, Announcement(), demoNavigationitems, marketingNavigationItems (+22 more)

### Community 5 - "Rutas del panel admin"
Cohesion: 0.12
Nodes (19): MessageButton(), MessagesPage(), UsersDashboardPage(), CalendarPage(), ButtonsPage(), Breadcrumb(), BreadcrumbProps, DefaultLayout() (+11 more)

### Community 6 - "Operaciones de campaña"
Cohesion: 0.05
Nodes (17): AttendanceRow, CampaignSummary, documentIdSchema, eventInputSchema, EventWithCount, getVotersSchema, idSchema, leaderInputSchema (+9 more)

### Community 7 - "Componente Alert"
Cohesion: 0.13
Nodes (20): Alert(), AlertDescription(), AlertTitle(), alertVariants, Avatar(), AvatarFallback(), AvatarImage(), Dialog() (+12 more)

### Community 8 - "Métodos de autenticación"
Cohesion: 0.10
Nodes (20): discordAuthMethod, emailAuthMethod, gitGubAuthMethod, googleAuthMethod, usernameAndPasswordAuthMethod, getPasswordResetEmailContent(), getVerificationEmailContent(), discordDataSchema (+12 more)

### Community 9 - "Acordeón y FAQ"
Cohesion: 0.13
Nodes (17): Accordion(), AccordionContent(), AccordionItem(), AccordionTrigger(), ExampleApp, ExampleCardProps, ExamplesCarousel(), FAQ (+9 more)

### Community 10 - "Notificaciones toast"
Cohesion: 0.14
Nodes (23): Toast(), ToastActionElement, ToastClose(), ToastDescription(), ToastProps, ToastProvider(), ToastTitle(), toastVariants (+15 more)

### Community 11 - "Demo IA: tareas"
Cohesion: 0.09
Nodes (17): demoAiAppSpec, createTask(), CreateTaskInput, createTaskInputSchema, deleteTask(), DeleteTaskInput, deleteTaskInputSchema, generateGptResponse() (+9 more)

### Community 12 - "Pagos Lemon Squeezy"
Cohesion: 0.15
Nodes (18): UnhandledWebhookEventError, updateUserLemonSqueezyPaymentDetails(), fetchUserCustomerPortalUrl(), getPlanIdByVariantId(), handleOrderCreated(), handleSubscriptionCancelled(), handleSubscriptionCreated(), handleSubscriptionExpired() (+10 more)

### Community 13 - "Webhook de Paddle"
Cohesion: 0.17
Nodes (21): getOpenSaasSubscriptionStatus(), getPriceId(), handlePaddleEvent(), handleSubscriptionChange(), handleTransactionCompleted(), paddleWebhook(), PaddleWebhookEvent, getPaymentPlanIdByPaymentProcessorPlanId() (+13 more)

### Community 14 - "Validación de variables"
Cohesion: 0.16
Nodes (14): zod@^4.3.6, googleAnalyticsEnvSchema, plausibleEnvSchema, authEnvSchema, demoAiAppEnvSchema, serverEnvValidationSchema, fileUploadEnvSchema, paymentPlansSchema (+6 more)

### Community 15 - "Dashboard de analítica"
Cohesion: 0.22
Nodes (18): AnalyticsDashboardPage(), ChartOneState, options, RevenueAndProfitChart(), SourcesTable(), PageViewsStats, TotalPageViewsCard(), TotalPayingUsersCard() (+10 more)

### Community 16 - "Dependencias de producción"
Cohesion: 0.08
Nodes (24): dependencies, @aws-sdk/s3-request-presigner@^3.523.0, @lemonsqueezy/lemonsqueezy.js@^3.2.0, lucide-react@^0.525.0, @polar-sh/sdk@^0.34.3, prettier-plugin-tailwindcss@^0.7.2, qrcode.react@^4.2.0, @radix-ui/react-dialog@^1.1.14 (+16 more)

### Community 17 - "Componente Card"
Cohesion: 0.17
Nodes (15): CardDescription(), CardFooter(), CardTitle(), cardVariants, Feature, Features(), FeaturesGrid(), FeaturesGridItem() (+7 more)

### Community 18 - "Checkout de Paddle"
Cohesion: 0.13
Nodes (13): @paddle/paddle-node-sdk@^3.8.0, createPaddleTransaction(), CreatePaddleTransactionArgs, ensurePaddleCustomer(), paddleApi, paddlePaymentProcessor, paddleMiddlewareConfigFn(), CreateCheckoutSessionArgs (+5 more)

### Community 19 - "Planes de pago"
Cohesion: 0.12
Nodes (20): CUSTOMER_PORTAL_RETURN_URL, PaymentPlanEffect, PaymentPlanId, Credits10, Hobby, Pro, paymentPlans, SubscriptionStatus (+12 more)

### Community 20 - "Dependencias de desarrollo"
Cohesion: 0.10
Nodes (19): devDependencies, @faker-js/faker@8.3.1, prisma@5.19.1, @tailwindcss/vite@^4.3.1, @types/express@^5.0.0, @types/node@^24.0.0, @types/react@^19.2.7, typescript@6.0.3 (+11 more)

### Community 21 - "Resultado de checkout"
Cohesion: 0.16
Nodes (12): CheckoutResult, Canceled, Success, lemonSqueezyPaymentProcessorClient, paddlePaymentProcessorClient, CheckoutSession, PaymentProcessorId, PaymentProcessorClient (+4 more)

### Community 22 - "Paquetes de la app"
Cohesion: 0.10
Nodes (19): @aws-sdk/s3-presigned-post@^3.750.0, clsx@^2.1.1, @hookform/resolvers@^5.1.1, openai@^6.27.0, @paddle/paddle-js@^1.6.4, @radix-ui/react-avatar@^1.1.10, @tailwindcss/forms@^0.5.11, @tailwindcss/typography@^0.5.19 (+11 more)

### Community 23 - "Checkout Lemon Squeezy"
Cohesion: 0.14
Nodes (13): createLemonSqueezyCheckoutSession(), LemonSqueezyCheckoutSessionParams, lemonSqueezyPaymentProcessor, lemonSqueezyMiddlewareConfigFn(), CHECKOUT_CANCELED_URL, CHECKOUT_CANCELED_URL_PATH, CHECKOUT_SUCCESS_URL, CHECKOUT_SUCCESS_URL_PATH (+5 more)

### Community 24 - "Config de shadcn/ui"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 25 - "Spec principal de Wasp"
Cohesion: 0.14
Nodes (10): adminSpec, authConfig, authSpec, campaignSpec, NotFoundPage(), head, clientEnvValidationSchema, emailSender (+2 more)

### Community 26 - "Formularios"
Cohesion: 0.14
Nodes (16): @radix-ui/react-label@^2.1.7, @radix-ui/react-slot@^1.2.3, react-hook-form@^7.60.0, FormControl(), FormDescription(), FormFieldContext, FormFieldContextValue, FormItem() (+8 more)

### Community 27 - "Imágenes de la landing"
Cohesion: 0.12
Nodes (8): GridFeature, examples, faqs, features, footerNavigation, testimonials, BlogUrl, DocsUrl

### Community 28 - "Stripe API y webhook"
Cohesion: 0.22
Nodes (14): stripeApi, constructStripeEvent(), getCustomerId(), getInvoicePaidAtDate(), getInvoicePriceId(), getOpenSaasSubscriptionStatus(), getSubscriptionPriceId(), handleCustomerSubscriptionDeleted() (+6 more)

### Community 29 - "TS config src"
Cohesion: 0.11
Nodes (17): compilerOptions, allowJs, composite, esModuleInterop, isolatedModules, jsx, lib, module (+9 more)

### Community 30 - "Página demo IA"
Cohesion: 0.15
Nodes (7): Checkbox(), ToastAction(), Schedule(), TaskCard(), TaskCardItem(), Todo(), TodoProps

### Community 31 - "TS config Wasp"
Cohesion: 0.12
Nodes (16): compilerOptions, allowJs, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+8 more)

### Community 32 - "Operaciones de pago"
Cohesion: 0.17
Nodes (9): CheckoutResultPage(), generateCheckoutSession(), GenerateCheckoutSessionInput, generateCheckoutSessionSchema, GeneratedCheckoutSession, getCustomerPortalUrl(), paymentSpec, paymentsMiddlewareConfigFn (+1 more)

### Community 33 - "Checkout de Polar"
Cohesion: 0.23
Nodes (8): paymentProcessorPlanIds, createPolarCheckoutSession(), CreatePolarCheckoutSessionArgs, ensurePolarCustomer(), polarPaymentProcessor, polarApi, polarMiddlewareConfigFn(), @polar-sh/sdk

### Community 34 - "Validación y usuarios"
Cohesion: 0.18
Nodes (8): getPaginatedUsers(), GetPaginatedUsersInput, GetPaginatedUsersOutput, getPaginatorArgsSchema, updateIsUserAdminById(), UpdateUserAdminByIdInput, updateUserAdminByIdInputSchema, userSpec

### Community 35 - "Analítica Plausible"
Cohesion: 0.24
Nodes (9): getDailyPageViews(), getPageviewsForDate(), getPrevDayViewsChangePercent(), getSources(), getTotalPageViews(), headers, PageViewSourcesResult, PageViewsResult (+1 more)

### Community 36 - "Acciones CRUD campaña"
Cohesion: 0.29
Nodes (13): createCampaignEvent(), createLeader(), createVoter(), deleteCampaignEvent(), deleteLeader(), deleteVoter(), ensureLeaderBelongsToUser(), getEventAttendance() (+5 more)

### Community 37 - "Datos demo de campaña"
Cohesion: 0.19
Nodes (10): getSubscriptionPaymentPlanIds(), DEMO_EMAIL, NEIGHBORHOODS, seedCampaignDemo(), STATIONS, generateMockUserData(), generateMockUsersData(), MockUserData (+2 more)

### Community 38 - "Spec de analítica"
Cohesion: 0.20
Nodes (4): analyticsSpec, DailyStatsValues, DailyStatsWithSources, getDailyStats()

### Community 39 - "Ajustes del admin"
Cohesion: 0.35
Nodes (3): SettingsPage(), Textarea(), react

### Community 40 - "Logos de clientes"
Cohesion: 0.25
Nodes (5): LOGOS, AstroLogo(), OpenAILogo(), PrismaLogo(), SalesforceLogo()

### Community 41 - "Config de Vercel"
Cohesion: 0.18
Nodes (10): includeFiles, maxDuration, buildCommand, framework, functions, api/index.mjs, installCommand, outputDirectory (+2 more)

### Community 42 - "Esquema de horario IA"
Cohesion: 0.22
Nodes (8): GeneratedSchedule, generatedScheduleSchema, Task, TaskItem, taskItemSchema, TaskPriority, taskPrioritySchema, taskSchema

### Community 43 - "Página de cuenta"
Cohesion: 0.36
Nodes (7): parsePaymentPlanId(), prettyPaymentPlanName(), BuyMoreButton(), CustomerPortalButton(), formatSubscriptionStatusMessage(), prettyPrintEndOfBillingPeriod(), UserCurrentSubscriptionPlan()

### Community 44 - "Google Analytics"
Cohesion: 0.38
Nodes (5): analyticsDataClient, getDailyPageViews(), getPrevDayViewsChangePercent(), getTotalPageViews(), PRIVATE_KEY

### Community 45 - "Script de build Vercel"
Cohesion: 0.33
Nodes (5): EMAIL_PROVIDER, PATH, REACT_APP_PADDLE_CLIENT_TOKEN, REACT_APP_PADDLE_SANDBOX_MODE, vercel-build.sh script

### Community 47 - "Formulario de tareas IA"
Cohesion: 0.50
Nodes (3): NewTaskForm(), handleGeneratePlan(), getAllTasksByUser()

### Community 48 - "TS config raíz"
Cohesion: 0.50
Nodes (3): exclude, files, references

## Knowledge Gaps
- **35 isolated node(s):** `../app/.wasp/out/server/bundle/app.js`, `Success`, `Canceled`, `PastDue`, `CancelAtPeriodEnd` (+30 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 372 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Ajustes del admin` to `Autenticación y páginas de cuenta`, `Tabla de usuarios admin`, `App raíz y cookies`, `Rutas del panel admin`, `Componente Alert`, `Acordeón y FAQ`, `Notificaciones toast`, `Dashboard de analítica`, `Dependencias de producción`, `Componente Card`, `Paquetes de la app`, `Formularios`, `Página demo IA`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **What connects `../app/.wasp/out/server/bundle/app.js`, `Success`, `Canceled` to the rest of the system?**
  _35 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Autenticación y páginas de cuenta` be split into smaller, more focused modules?**
  _Cohesion score 0.05601194921583271 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `Componente Alert` to `Autenticación y páginas de cuenta`, `Tabla de usuarios admin`, `App raíz y cookies`, `Rutas del panel admin`, `Ajustes del admin`, `Acordeón y FAQ`, `Notificaciones toast`, `Dashboard de analítica`, `Componente Card`, `Formularios`, `Página demo IA`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `Tabla de usuarios admin` be split into smaller, more focused modules?**
  _Cohesion score 0.08181818181818182 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `Validación de variables` to `Operaciones de pago`, `Validación y usuarios`, `Subida de archivos S3`, `Operaciones de campaña`, `Métodos de autenticación`, `Esquema de horario IA`, `Demo IA: tareas`, `Pagos Lemon Squeezy`, `Paquetes de la app`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `Docs para agentes y README` be split into smaller, more focused modules?**
  _Cohesion score 0.05496828752642706 - nodes in this community are weakly interconnected._