# Spring Boot Setup

## Dependencias Starter

```xml
<!-- Maven pom.xml -->
<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.2.0</version>
</parent>

<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
</dependencies>
```

## Application Properties

```yaml
# application.yml
spring:
  application:
    name: my-service
  datasource:
    url: jdbc:postgresql://localhost:5432/mydb
    username: postgres
    password: ${DB_PASSWORD}
  jpa:
    hibernate.ddl-auto: none
    show-sql: false

server:
  port: ${PORT:8080}
  compression:
    enabled: true

logging:
  level:
    root: INFO
    com.myproject: DEBUG
```

## @SpringBootApplication

```java
@SpringBootApplication
@EnableJpaRepositories
@EnableGlobalMethodSecurity(prePostEnabled = true)
public class Application {

    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }

    @Bean
    public ModelMapper modelMapper() {
        return new ModelMapper();
    }
}
```

## Profiles

```java
@Profile("local")
@Configuration
public class LocalConfig {
    // Config local
}

@Profile("prod")
@Configuration
public class ProdConfig {
    // Config produccion
}
```

```bash
# Activo profile
java -jar app.jar --spring.profiles.active=prod
```
