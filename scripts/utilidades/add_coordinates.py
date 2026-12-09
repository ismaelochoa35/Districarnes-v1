import sys
sys.path.insert(0, 'BACKEND')
from app.database import get_connection

# Coordenadas aproximadas para cada localidad de Bogotá
LOCALITY_COORDINATES = {
    'Usaquén': (4.7240, -74.0360),
    'Suba': (4.7410, -74.0900),
    'Engativá': (4.7230, -74.1350),
    'Chapinero': (4.6500, -74.0630),
    'Santa Fe': (4.6010, -74.0810),
    'Los Mártires': (4.5940, -74.0770),
    'Teusaquillo': (4.6270, -74.0690),
    'Bosa': (4.6180, -74.2120),
    'Ciudad Bolívar': (4.5750, -74.1350),
    'San Cristóbal': (4.5480, -74.1110),
    'Rafael Uribe Uribe': (4.5540, -74.1170),
    'Usme': (4.4930, -74.1040),
    'Tunjuelito': (4.5660, -74.1310),
    'Antonio Nariño': (4.5810, -74.1390),
    'Puente Aranda': (4.6050, -74.1290),
    'Fontibón': (4.6940, -74.1450),
    'Kennedy': (4.6260, -74.1540),
    'Barrios Unidos': (4.6600, -74.0820),
}

# Coordenadas por defecto para Bogotá centro
DEFAULT_COORDINATES = (4.5709, -74.2973)

import random

def get_coordinates_for_locality(locality, index=0):
    if locality in LOCALITY_COORDINATES:
        base_lat, base_lon = LOCALITY_COORDINATES[locality]
        # Agregar variación aleatoria pequeña para evitar solapamiento
        # Variación de aproximadamente 0.005 grados (~500m)
        lat_variation = random.uniform(-0.005, 0.005)
        lon_variation = random.uniform(-0.005, 0.005)
        return (base_lat + lat_variation, base_lon + lon_variation)
    # Si no está en el diccionario, usar coordenadas por defecto con variación
    return DEFAULT_COORDINATES

def update_store_coordinates():
    connection = get_connection()
    cursor = connection.cursor(dictionary=True)
    
    # Obtener todas las tiendas activas
    cursor.execute('SELECT id, slug, nombre, localidad FROM tiendas WHERE estado = "activa"')
    stores = cursor.fetchall()
    
    print(f'Procesando {len(stores)} carnicerías...')
    
    updated_count = 0
    for index, store in enumerate(stores):
        slug = store['slug']
        locality = store.get('localidad') or ''
        
        # Saltar Districarnes IMO (tienda principal)
        if slug == 'districarnes-imo':
            continue
        
        # Obtener coordenadas para la localidad con variación
        lat, lon = get_coordinates_for_locality(locality, index)
        
        # Actualizar coordenadas en la base de datos
        cursor.execute(
            'UPDATE tiendas SET latitud = %s, longitud = %s WHERE id = %s',
            (lat, lon, store['id'])
        )
        updated_count += 1
        if updated_count <= 5:  # Solo mostrar los primeros 5 para no saturar
            print(f'OK {store["nombre"]} ({locality}): {lat:.4f}, {lon:.4f}')
    
    connection.commit()
    cursor.close()
    connection.close()
    
    print(f'\n✅ Se actualizaron {updated_count} carnicerías con coordenadas')

if __name__ == '__main__':
    update_store_coordinates()
