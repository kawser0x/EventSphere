FROM composer:2 AS composer

FROM php:8.4-apache-bookworm

ENV PORT=10000
WORKDIR /var/www/html

RUN apt-get update \
    && apt-get install -y --no-install-recommends unzip \
    && rm -rf /var/lib/apt/lists/* \
    && docker-php-ext-install pdo_mysql \
    && printf 'Listen ${PORT}\n' > /etc/apache2/ports.conf \
    && printf 'upload_max_filesize=5M\npost_max_size=12M\n' > /usr/local/etc/php/conf.d/uploads.ini

COPY --from=composer /usr/bin/composer /usr/local/bin/composer
COPY docker/apache.conf /etc/apache2/sites-available/000-default.conf
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --prefer-dist --no-autoloader

COPY . .
RUN composer dump-autoload --no-dev --optimize \
    && composer check-platform-reqs --no-dev \
    && install -d -o www-data -g www-data storage/cache storage/private

EXPOSE 10000
CMD ["sh", "-c", "php docker/create-database.php && php vendor/bin/phinx migrate && exec apache2-foreground"]
