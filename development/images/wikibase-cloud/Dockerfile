# Bake supplies the shared Wikibase build with the application at /var/www/html/w.
# hadolint ignore=DL3006
FROM wikibase-application

# Bake supplies the WBStack source checkout as a named build context.
# hadolint ignore=DL3022
COPY --from=cloud-source --chown=www-data:www-data /dist-persist/LocalSettings.php /dist-persist/health.php /dist-persist/robots.txt /var/www/html/w/
# hadolint ignore=DL3022
COPY --from=cloud-source --chown=www-data:www-data /dist-persist/resources/ /var/www/html/w/resources/
# hadolint ignore=DL3022
COPY --from=cloud-source --chown=www-data:www-data /dist-persist/wbstack/ /var/www/html/w/wbstack/
# hadolint ignore=DL3022
COPY --from=cloud-source /sync/05-entrypoint-overrides.php /tmp/wbstack/sync/
RUN docker-php-ext-install pcntl; \
    ln -s /var/www/html/w /tmp/wbstack/dist; \
    php /tmp/wbstack/sync/05-entrypoint-overrides.php; \
    rm -r /tmp/wbstack; \
    printf '%s\n' \
        'memory_limit=256M' \
        'opcache.memory_consumption=128' \
        'opcache.interned_strings_buffer=8' \
        'opcache.max_accelerated_files=4000' \
        'opcache.revalidate_freq=60' \
        > /usr/local/etc/php/conf.d/wbstack.ini

ARG LOCALIZATION_CACHE_THREAD_COUNT=1
RUN WBS_DOMAIN=maint php w/maintenance/rebuildLocalisationCache.php \
        --threads="${LOCALIZATION_CACHE_THREAD_COUNT}"
