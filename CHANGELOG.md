# Changelog

## [1.1.0](https://github.com/ganna42/ai-for-developers-project-386/compare/v1.0.0...v1.1.0) (2026-12-17)


### Features

* add docker image and render deploy config ([03b3223](https://github.com/ganna42/ai-for-developers-project-386/commit/03b3223d7b2096dd854ebd4585ca4ebfcf42b8dc)), refs [#29](https://github.com/ganna42/ai-for-developers-project-386/issues/29)


### Bug Fixes

* clarify meeting type id validation wording ([023c2a3](https://github.com/ganna42/ai-for-developers-project-386/commit/023c2a36eab70209b6ec0be738d3937507085ec9)), refs [#29](https://github.com/ganna42/ai-for-developers-project-386/issues/29)
* show server conflict message in booking UI ([947e9c2](https://github.com/ganna42/ai-for-developers-project-386/commit/947e9c2a83e8c32292d743fa002ecbda675874d8)), refs [#29](https://github.com/ganna42/ai-for-developers-project-386/issues/29)

## 1.0.0 (2026-12-16)


### Features

* add Fastify API validated against the contract ([d9c16cc](https://github.com/ganna42/ai-for-developers-project-386/commit/d9c16cca230b85de05bc467610171281611bdd68))
* add home page and booking stub route ([e62f633](https://github.com/ganna42/ai-for-developers-project-386/commit/e62f633b1defc14e5d93e6ed90930f6bd3d040c0))
* add Mantine web app using the generated SDK ([852c0e8](https://github.com/ganna42/ai-for-developers-project-386/commit/852c0e84140871062c83bf3427f7d520b2da05d5))
* add TypeSpec contract and generated API client ([d299bcd](https://github.com/ganna42/ai-for-developers-project-386/commit/d299bcde1ca2ea6b1d4aa9d148ce4bbf8ddae76f))
* define booking API contract and regenerate client ([3443a6c](https://github.com/ganna42/ai-for-developers-project-386/commit/3443a6c2f01bc8727228401bfe863630ace83520))
* **server:** create bookings with conflict detection ([37a7c1a](https://github.com/ganna42/ai-for-developers-project-386/commit/37a7c1a31c321861213b1289fe7f9333a77f5571))
* **server:** create meeting types with validation ([9c479cf](https://github.com/ganna42/ai-for-developers-project-386/commit/9c479cf52a5364c95855362de2adb12d854f8fe6))
* **server:** list upcoming bookings ([9aacf0f](https://github.com/ganna42/ai-for-developers-project-386/commit/9aacf0ff27f1de735d17322091262bf9249d2325))
* **server:** serve 14 days of meeting type slots ([0420074](https://github.com/ganna42/ai-for-developers-project-386/commit/0420074553cf32b9c584490093beffd883db708a))
* **server:** serve a single meeting type by id ([52f585d](https://github.com/ganna42/ai-for-developers-project-386/commit/52f585d34201e3b84e3cbdd05ef867c205bae83b))
* **server:** serve meeting types in creation order ([00b3667](https://github.com/ganna42/ai-for-developers-project-386/commit/00b36678e2f5e0f674c6d3999bd431b35cb06140))
* **web:** add admin meeting types page ([dab6a26](https://github.com/ganna42/ai-for-developers-project-386/commit/dab6a26d0843d6f8ab83ae5bbfde0c6bb710ece5))
* **web:** book a slot with summary and conflict handling ([e6c6a75](https://github.com/ganna42/ai-for-developers-project-386/commit/e6c6a75f1558f077adffa2d8e180f1676dc3eb34))
* **web:** handle an unknown meeting type on the type page ([7a72168](https://github.com/ganna42/ai-for-developers-project-386/commit/7a72168918ee490d843fac261cd06df19322bdf0))
* **web:** open a meeting type from the booking list ([9e62cae](https://github.com/ganna42/ai-for-developers-project-386/commit/9e62cae9a4345681b14b8c3f508c748a9b5910c2))
* **web:** show 14-day slots calendar on the type page ([8364055](https://github.com/ganna42/ai-for-developers-project-386/commit/8364055f5e830ccbe4ea8400804074c64f3a5557))
* **web:** show a meeting type page on /booking/:typeId ([1c69d9a](https://github.com/ganna42/ai-for-developers-project-386/commit/1c69d9a5dc47220adf3f1497ae95f12650be7b39))
* **web:** show meeting types on booking page ([329913e](https://github.com/ganna42/ai-for-developers-project-386/commit/329913eda1817fba0055432f9f0faf0dea0f95d1))
* **web:** show upcoming meetings in admin ([b6f9af7](https://github.com/ganna42/ai-for-developers-project-386/commit/b6f9af78a1cf3c1829b68a2f097a641f8d33f81f))


### Bug Fixes

* **web:** proxy booking requests to the API ([a9bd687](https://github.com/ganna42/ai-for-developers-project-386/commit/a9bd687ce7d8dec3b821fd223b5d81dc294bc550))
