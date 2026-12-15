import { Button, Container, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

export function HomePage() {
  return (
    <Container size="sm" py="xl">
      <Stack gap="md">
        <Title order={1}>Календарь звонков</Title>
        <Text c="dimmed">Выберите удобное время для звонка — без регистрации.</Text>
        <Button component={Link} to="/booking" w="fit-content">
          Записаться
        </Button>
      </Stack>
    </Container>
  );
}
