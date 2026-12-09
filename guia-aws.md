# Siguiente paso en AWS Academy · Red del proyecto 03

Inicia **Learner Lab → Start Lab** y entra a la consola de AWS desde el laboratorio. Trabaja en la región habilitada por el curso. Anota la región y la zona que vas a utilizar. Para una primera implementación, usar una zona común para las dos subredes simplifica el despliegue. Registra el riesgo de interrupción de esa zona y cómo recuperarías el servicio.

## 1. Crear la VPC y sus subredes

En **VPC → Your VPCs → Create VPC**, selecciona **VPC only**.

| Campo | Valor |
|---|---|
| Nombre | `VPC-03` |
| IPv4 CIDR | `10.3.0.0/16` |
| IPv6 | Sin bloque |
| Tenancy | Default |

En **Subnets → Create subnet**, selecciona la VPC anterior y agrega ambas subredes.

| Subred | CIDR IPv4 | Asignación de IPv4 pública |
|---|---|---|
| `publica-03` | `10.3.1.0/24` | Habilitar para la EC2 web |
| `privada-03` | `10.3.2.0/24` | Deshabilitada |

Configura la asignación pública desde **Actions → Edit subnet settings**. Los octetos usan el número `3` y los nombres llevan el identificador `03`. [Crear una VPC](https://docs.aws.amazon.com/vpc/latest/userguide/create-vpc.html)

## 2. Configurar enlazado y rutas

1. En **Internet gateways**, crea `IGW-03` y adjúntalo a `VPC-03`.
2. En **Route tables**, crea `rt-publica-03` y `rt-privada-03` en `VPC-03`.
3. Edita **Subnet associations** en cada tabla y asocia explícitamente la subred que le corresponde.
4. En `rt-publica-03` agrega destino `0.0.0.0/0` con destino de enlace **Internet Gateway → IGW-03**. En `rt-privada-03` conserva la ruta `10.3.0.0/16 → local`.
5. Captura ambas tablas con la asociación a su subred. Una vez instalada la base, vuelve a capturar la ruta privada final si usaste un NAT temporal. [Tablas de rutas de subred](https://docs.aws.amazon.com/vpc/latest/userguide/subnet-route-tables.html)

## 3. Crear los Security Groups

Crea ambos grupos de seguridad en `VPC-03` y luego agrega las reglas de entrada.

| Grupo | Protocolo y puerto | Origen |
|---|---|---|
| `sg-web-03` | TCP 80 | `0.0.0.0/0` |
| `sg-web-03` | TCP 443 | `0.0.0.0/0` |
| `sg-web-03` | TCP 22 | **My IP**, tu IPv4 administrativa `/32` |
| `sg-bd-03` | TCP 5432 | `sg-web-03` |
| `sg-bd-03` | TCP 22 | `sg-web-03` |

Si cambias de red, actualiza la regla administrativa de `sg-web-03` con **My IP**. La web puede seguir abierta a cualquier IPv4. La conexión a `bd-03` pasa por `web-03`. [Reglas de seguridad de EC2](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-rules-reference.html)

## 4. Lanzar las EC2 e instalar la aplicación

Lanza dos instancias Ubuntu Server usando un tamaño autorizado por el laboratorio. Elige `publica-03` y `sg-web-03` para `web-03`, con IPv4 pública, y `privada-03` y `sg-bd-03` para `bd-03`, con IPv4 pública deshabilitada. Aplica el mismo nombre al hostname de Ubuntu con `sudo hostnamectl set-hostname web-03` o `sudo hostnamectl set-hostname bd-03` según corresponda.

Si tu laboratorio permite un NAT temporal, úsalo solo para instalar paquetes en `bd-03`. Retira su ruta y elimina el NAT cuando hayas instalado los paquetes necesarios para PostgreSQL y el endurecimiento. Los NAT gateways pueden consumir presupuesto incluso con poco tráfico. Mantén la IPv4 pública de `bd-03` deshabilitada. [NAT gateways y subredes privadas](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-startup-security-baseline/wkld-10.html)

Con acceso a las instancias, aplica [la instalación del caso](caso/README.md#instalar-en-aws). Registra en el gestor la zona elegida, los comandos y las capturas de tu laboratorio. Quedan para los pasos siguientes el endurecimiento de los dos hosts, los respaldos, la restauración, las pruebas y el TOTP.
